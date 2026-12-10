<?php
declare(strict_types=1);

function startSession(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    ini_set('session.use_strict_mode','1');
    ini_set('session.use_only_cookies','1');
    ini_set('session.gc_maxlifetime', (string)setting('SESSION_MAX_SECONDS',28800,60,604800));
    session_save_path(storageDir('sessions'));
    $secure = env('APP_ENV','production') === 'production';
    session_name($secure ? '__Host-cam_session' : 'cam_session');
    session_cache_limiter('');
    session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>$secure,'httponly'=>true,'samesite'=>'Strict']);
    if (!session_start()) throw new RuntimeException('Unable to start session');
}

function destroySession(): void {
    $_SESSION = [];
    session_destroy();
    $cookie = session_get_cookie_params();
    setcookie(session_name(),'', ['expires'=>1,'path'=>'/','secure'=>$cookie['secure'],'httponly'=>true,'samesite'=>'Strict']);
}

function admin(bool $mutation = false): int {
    startSession();
    $now = time();
    if (!isset($_SESSION['admin'],$_SESSION['last'],$_SESSION['started']) ||
        $now - $_SESSION['last'] >= setting('SESSION_IDLE_SECONDS',1800,1,86400) ||
        $now - $_SESSION['started'] >= setting('SESSION_MAX_SECONDS',28800,60,604800)) {
        destroySession();
        throw new ApiError(401,'authentication_required');
    }
    $id = (int)$_SESSION['admin'];
    if (!sql('SELECT id FROM admins WHERE id=? AND active=1',[$id])->fetchColumn()) {
        destroySession();
        throw new ApiError(401,'authentication_required');
    }
    if ($mutation) {
        sameOrigin();
        if (!hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) throw new ApiError(403,'csrf_invalid');
    }
    $_SESSION['last'] = $now;
    return $id;
}

function hashPassword(string $password): string {
    return password_hash($password, defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_DEFAULT);
}

function login(): never {
    sameOrigin(true);
    $data = body();
    allowed($data,['email','password']);
    $limit = setting('LOGIN_RATE_LIMIT',8,1,100);
    rateLimit('login-ip',$limit,900);
    $email = strtolower(emailField($data));
    $password = $data['password'] ?? null;
    if (!is_string($password) || strlen($password) < 1 || strlen($password) > 1024) invalid('password');
    $account = sql('SELECT id,password_hash FROM admins WHERE email=? AND active=1',[$email])->fetch();
    $valid = password_verify($password,$account['password_hash'] ?? '$2y$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy');
    if (!$account || !$valid) {
        audit('login_failed');
        throw new ApiError(401,'invalid_credentials');
    }
    startSession();
    session_regenerate_id(true);
    $_SESSION = ['admin'=>(int)$account['id'],'started'=>time(),'last'=>time(),'csrf'=>bin2hex(random_bytes(32))];
    audit('login_success',['admin'=>$_SESSION['admin']]);
    respond(['id'=>(string)$_SESSION['admin'],'csrfToken'=>$_SESSION['csrf']]);
}
