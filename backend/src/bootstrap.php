<?php
declare(strict_types=1);

define('BACKEND_ROOT', dirname(__DIR__));
date_default_timezone_set('UTC');
ini_set('display_errors', '0');
$local = BACKEND_ROOT . '/.env';
if (is_file($local)) {
    $values = parse_ini_file($local, false, INI_SCANNER_RAW);
    if ($values === false) throw new RuntimeException('Invalid environment file');
    foreach ($values as $key => $value) {
        if (getenv($key) === false) putenv("$key=$value");
    }
}
foreach (['Support', 'Storage', 'Auth', 'Catalogue', 'AdminCatalogue', 'Requests'] as $module) {
    require_once __DIR__ . "/$module.php";
}
