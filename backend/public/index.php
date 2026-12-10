<?php
declare(strict_types=1);

define('REQUEST_ID', bin2hex(random_bytes(12)));
ini_set('display_errors','0');
header('X-Request-Id: ' . REQUEST_ID);
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; sandbox");

try {
    require dirname(__DIR__) . '/src/bootstrap.php';
    $path=parse_url($_SERVER['REQUEST_URI']??'/',PHP_URL_PATH);
    $method=$_SERVER['REQUEST_METHOD']??'GET';
    if (!is_string($path) || strlen($path)>350) throw new ApiError(400,'invalid_path');
    $parts=explode('/',trim($path,'/'));
    if (array_slice($parts,0,2)!==['api','v1']) throw new ApiError(404,'not_found');
    $route=array_slice($parts,2);
    if ($route===['categories']) {
        method($method,['GET']);
        respond(array_map(fn($code)=>['id'=>$code],CATEGORIES));
    }
    if (in_array($route[0]??'', ['sale-offers','rental-offers'],true) && count($route)<=2) {
        method($method,['GET']);
        catalogue($route[0]==='rental-offers',$route[1]??null);
    }
    if (($route[0]??'')==='media' && count($route)===2) {
        method($method,['GET']);
        mediaPublic(identifier($route[1]));
    }
    $requestRoutes=['contact-requests'=>'contact','consignment-requests'=>'consignment','custom-search-requests'=>'custom-search',
        'rental-requests'=>'rental','contact'=>'contact','consignment'=>'consignment','vehicle-search'=>'custom-search'];
    if (count($route)===1 && isset($requestRoutes[$route[0]])) {
        method($method,['POST']);
        submitRequest($requestRoutes[$route[0]]);
    }
    if (($route[0]??'')!=='admin') throw new ApiError(404,'not_found');
    if ($route===['admin','auth','login']) {
        method($method,['POST']);
        login();
    }
    $actor=admin(!in_array($method,['GET','HEAD'],true));
    if ($route===['admin','auth','logout']) {
        method($method,['POST']);
        destroySession();
        audit('logout',['admin'=>$actor]);
        respond(null,204);
    }
    if ($route===['admin','auth','me']) {
        method($method,['GET']);
        respond(['id'=>(string)$actor,'csrfToken'=>$_SESSION['csrf']]);
    }
    session_write_close();
    $resource=$route[1]??'';
    $record=$route[2]??null;
    if (in_array($resource,['vehicles','sale-offers','rental-offers'],true) && count($route)<=3) {
        method($method,$record===null?['GET','POST']:['GET','PATCH']);
        $id=$record===null?null:identifier($record);
        if ($resource==='vehicles') adminVehicles($method,$id,$actor);
        adminOffers($resource==='rental-offers',$method,$id,$actor);
    }
    if ($resource==='vehicles' && count($route)===4 && $route[3]==='media') {
        method($method,['POST']);
        adminMediaUpload(identifier($record),$actor);
    }
    if ($resource==='media' && count($route)===3) {
        method($method,['GET','POST','PATCH','DELETE']);
        $id=identifier($record);
        if ($method==='POST') adminMediaUpload((int)expectRow(sql('SELECT vehicle_id FROM vehicle_media WHERE id=?',[$id]))['vehicle_id'],$actor,$id);
        adminMedia($method,$id,$actor);
    }
    if ($resource==='request-files' && count($route)===3) {
        method($method,['GET']);
        $row=expectRow(sql('SELECT storage_key,mime FROM request_files WHERE id=?',[identifier($record)]));
        audit('private_document_access',['admin'=>$actor,'document'=>$record]);
        sendFile($row,'requests');
    }
    if (isset($requestRoutes[$resource]) && str_ends_with($resource,'-requests') && count($route)<=3) {
        method($method,$record===null?['GET']:['GET','PATCH','DELETE']);
        adminRequests($method,$requestRoutes[$resource],$record,$actor);
    }
    throw new ApiError(404,'not_found');
} catch (Throwable $e) {
    $expected=$e instanceof ApiError;
    $status=$expected?$e->status:500;
    if (!$expected) {
        if (function_exists('audit')) audit('internal_error',['type'=>get_class($e),'source'=>basename($e->getFile()),'line'=>$e->getLine()]);
        else error_log('CAM AUTO bootstrap failed');
    }
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok'=>false,'error'=>['code'=>$expected?$e->getMessage():'internal_error',
        'fields'=>(object)($expected?$e->fields:[])],'requestId'=>REQUEST_ID],JSON_INVALID_UTF8_SUBSTITUTE);
}

function method(string $actual,array $allowed): void {
    if (!in_array($actual,$allowed,true)) {
        header('Allow: ' . implode(', ',$allowed));
        throw new ApiError(405,'method_not_allowed');
    }
}
