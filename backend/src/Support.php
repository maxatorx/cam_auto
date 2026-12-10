<?php
declare(strict_types=1);

final class ApiError extends RuntimeException {
    public function __construct(public readonly int $status, string $code, public readonly array $fields = []) {
        parent::__construct($code);
    }
}

function env(string $key, string $default = ''): string {
    $value = getenv($key);
    return $value === false || $value === '' ? $default : $value;
}

function setting(string $key, int $default, int $min, int $max): int {
    $value = filter_var(env($key, (string)$default), FILTER_VALIDATE_INT, ['options' => ['min_range' => $min, 'max_range' => $max]]);
    if ($value === false) throw new RuntimeException('Invalid numeric setting');
    return $value;
}

function appKey(): string {
    $key = env('APP_KEY');
    if (strlen($key) < 32) throw new RuntimeException('APP_KEY missing or too short');
    return $key;
}

function db(): PDO {
    static $db;
    if ($db) return $db;
    $dsn = env('DB_DSN');
    if (!str_starts_with($dsn, 'mysql:')) throw new RuntimeException('MySQL DSN required');
    $db = new PDO($dsn, env('DB_USER'), env('DB_PASSWORD'), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $db->exec("SET time_zone='+00:00'");
    return $db;
}

function sql(string $statement, array $params = []): PDOStatement {
    $query = db()->prepare($statement);
    $query->execute($params);
    return $query;
}

function atomic(callable $work): mixed {
    db()->beginTransaction();
    try {
        $result = $work();
        db()->commit();
        return $result;
    } catch (Throwable $exception) {
        if (db()->inTransaction()) db()->rollBack();
        throw $exception;
    }
}

function encode(mixed $value): string {
    return json_encode($value, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

function decodeObject(string $raw, string $field = 'body'): array {
    try {
        $decoded = json_decode($raw, true, 16, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        throw new ApiError(400, 'invalid_json', [$field => 'invalid_json']);
    }
    return objectValue($decoded, $field);
}

function objectValue(mixed $value, string $field): array {
    if (!is_array($value) || ($value && array_is_list($value))) invalid($field, 'object_required');
    return $value;
}

function invalid(string $field, string $code = 'invalid_value'): never {
    throw new ApiError(422, 'validation_failed', [$field => $code]);
}

function allowed(array $data, array $fields): void {
    foreach (array_diff(array_keys($data), $fields) as $key) invalid((string)$key, 'unexpected_field');
}

function strField(array $data, string $field, int $max, bool $required = false): ?string {
    $v = $data[$field] ?? null;
    if ($v === null || (is_string($v) && trim($v) === '')) {
        if ($required) invalid($field, 'required');
        return null;
    }
    if (!is_string($v) || !preg_match('//u', $v) || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $v)
        || preg_match_all('/./us', $v) > $max) invalid($field);
    return trim($v);
}

function choice(array $data, string $field, array $choices, bool $required = false): ?string {
    $v = strField($data, $field, 120, $required);
    if ($v !== null && !in_array($v, $choices, true)) invalid($field);
    return $v;
}

function decimal(array $data, string $field, float $max = 9999999999.99, bool $integer = false): ?string {
    $v = $data[$field] ?? null;
    if ($v === null || $v === '') return null;
    if ((!is_string($v) && !is_int($v) && !is_float($v)) ||
        !preg_match($integer ? '/^\d{1,10}$/D' : '/^\d{1,10}(?:\.\d{1,2})?$/D', (string)$v)
        || (float)$v > $max) invalid($field);
    return (string)$v;
}

function boolField(array $data, string $field): bool {
    if (!array_key_exists($field, $data)) return false;
    if (!is_bool($data[$field])) invalid($field);
    return $data[$field];
}

function dateField(array $data, string $field, bool $required = false): ?string {
    $value = strField($data, $field, 10, $required);
    if ($value === null) return null;
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
    if (!$date || $date->format('Y-m-d') !== $value || $value < '1000-01-01') invalid($field);
    return $value;
}

function emailField(array $data): string {
    $email = strField($data, 'email', 254, true);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n]/', $email)) invalid('email');
    return $email;
}

function body(): array {
    $limit = setting('MAX_REQUEST_BYTES', 67108864, 1024, 134217728);
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $limit) throw new ApiError(413, 'request_too_large');
    $type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
    if ($type === 'multipart/form-data') {
        allowed($_POST, ['inquiry','website']);
        if (!isset($_POST['inquiry'])) throw new ApiError(empty($_POST) && empty($_FILES) ? 413 : 400, 'missing_multipart_inquiry');
        return decodeObject(strField($_POST, 'inquiry', 65536, true), 'inquiry')
            + (isset($_POST['website']) ? ['website' => $_POST['website']] : []);
    }
    if ($type !== 'application/json') throw new ApiError(415, 'unsupported_content_type');
    $raw = file_get_contents('php://input', false, null, 0, min($limit, 131072) + 1);
    if ($raw === false || strlen($raw) > min($limit, 131072)) throw new ApiError(413, 'request_too_large');
    return decodeObject($raw);
}

function identifier(string $value): int {
    if (!preg_match('/^[1-9][0-9]{0,15}$/D', $value)) throw new ApiError(404, 'not_found');
    return (int)$value;
}

function expectRow(PDOStatement $stmt): array {
    $row = $stmt->fetch();
    if (!$row) throw new ApiError(404, 'not_found');
    return $row;
}

function sameOrigin(bool $required = false): void {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if (($required || $origin !== '') && ($origin === '' || !hash_equals(env('APP_ORIGIN'), $origin))) {
        throw new ApiError(403, 'origin_forbidden');
    }
    if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') throw new ApiError(403, 'origin_forbidden');
}

function rateLimit(string $scope, int $limit, int $seconds, string $identity = ''): void {
    $bucket = hash_hmac('sha256', "$scope|" . ($_SERVER['REMOTE_ADDR'] ?? '') . "|$identity", appKey());
    $start = intdiv(time(), $seconds) * $seconds;
    $hits = atomic(function () use ($bucket, $start) {
        sql('INSERT INTO rate_limits(bucket,window_start,hits) VALUES(?,?,1) ON DUPLICATE KEY UPDATE hits=hits+1', [$bucket,$start]);
        return (int)sql('SELECT hits FROM rate_limits WHERE bucket=? AND window_start=?', [$bucket,$start])->fetchColumn();
    });
    if ($hits > $limit) {
        header('Retry-After: ' . max(1, $start + $seconds - time()));
        audit('rate_limited', ['scope' => $scope]);
        throw new ApiError(429, 'rate_limited');
    }
}

function audit(string $event, array $meta = []): void {
    try {
        $path = storageDir('logs') . '/events.jsonl';
        $fp = fopen($path, 'c+b');
        if (!$fp) return;
        try {
            if (!flock($fp, LOCK_EX)) return;
            if ((fstat($fp)['size'] ?? 0) > 2097152) ftruncate($fp, 0);
            fseek($fp, 0, SEEK_END);
            fwrite($fp, encode(['at'=>gmdate(DATE_ATOM),'event'=>$event,'requestId'=>defined('REQUEST_ID') ? REQUEST_ID : null] + $meta) . PHP_EOL);
        } finally { fclose($fp); }
    } catch (Throwable) { error_log('CAM AUTO audit unavailable'); }
}

function respond(mixed $data, int $status = 200, ?array $meta = null): never {
    http_response_code($status);
    if ($status !== 204) {
        header('Content-Type: application/json; charset=utf-8');
        echo encode(['ok'=>true,'data'=>$data,'requestId'=>REQUEST_ID] + ($meta === null ? [] : ['meta'=>$meta]));
    }
    exit;
}
