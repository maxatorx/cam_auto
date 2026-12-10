<?php
declare(strict_types=1);

function storageDir(string $bucket): string {
    if (!in_array($bucket, ['media','requests','logs','sessions'], true)) throw new LogicException('Invalid storage bucket');
    $dir = env('STORAGE_DIR', BACKEND_ROOT . '/storage');
    if (!is_dir($dir) && !mkdir($dir, 0700, true) && !is_dir($dir)) throw new RuntimeException('Cannot initialize storage');
    $path = realpath($dir);
    $doc = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
    if ($path === false || ($doc && (strtolower($path) === strtolower($doc)
        || str_starts_with(strtolower($path), strtolower($doc) . DIRECTORY_SEPARATOR)))) throw new RuntimeException('Private storage required');
    $sub = $path . DIRECTORY_SEPARATOR . $bucket;
    if (is_link($sub)) throw new RuntimeException('Invalid storage directory');
    if (!is_dir($sub) && !mkdir($sub, 0700) && !is_dir($sub)) throw new RuntimeException('Cannot initialize bucket');
    return $sub;
}

function filePath(string $bucket, string $key): string {
    if (!preg_match('/^[a-f0-9]{48}$/D', $key)) throw new LogicException('Invalid storage key');
    return storageDir($bucket) . DIRECTORY_SEPARATOR . $key;
}

function uploads(string $field, int $max): array {
    $file = $_FILES[$field] ?? null;
    if ($file === null) return [];
    $items = [];
    if (!is_array($file['error'])) {
        foreach ($file as $key => $value) $file[$key] = [$value];
    }
    if (count($file['error']) > $max) invalid($field, 'too_many_files');
    foreach ($file['error'] as $i => $error) {
        if ($error === UPLOAD_ERR_NO_FILE) continue;
        if ($error === UPLOAD_ERR_INI_SIZE || $error === UPLOAD_ERR_FORM_SIZE) throw new ApiError(413, 'file_too_large');
        if ($error !== UPLOAD_ERR_OK || !is_string($file['tmp_name'][$i]) || !is_uploaded_file($file['tmp_name'][$i])) invalid($field, 'upload_failed');
        $items[] = ['path'=>$file['tmp_name'][$i], 'name'=>$file['name'][$i]];
    }
    return $items;
}

function storeUpload(array $file, string $bucket, bool $pdf = false): array {
    $formats = $pdf ? ['pdf' => 'application/pdf'] : ['jpg'=>'image/jpeg','jpeg'=>'image/jpeg','png'=>'image/png','webp'=>'image/webp'];
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['path']);
    if (($formats[$ext] ?? null) !== $mime) invalid('files', 'unsupported_format');
    $bytes = filesize($file['path']);
    if (!$bytes || $bytes > setting('MAX_FILE_BYTES', 8388608, 1024, 33554432)) throw new ApiError(413, 'file_too_large');
    $width = $height = null;
    if (!$pdf) {
        $size = @getimagesize($file['path']);
        $edge = setting('MAX_IMAGE_EDGE', 7500, 100, 15000);
        if (!$size || ($size['mime'] ?? '') !== $mime || min($size[0],$size[1]) < 1 || max($size[0],$size[1]) > $edge ||
            $size[0]*$size[1] > setting('MAX_IMAGE_PIXELS',25000000,10000,50000000)) invalid('files','invalid_dimensions');
        [$width,$height] = $size;
    }
    $key = bin2hex(random_bytes(24));
    $dest = filePath($bucket,$key);
    // Public media is always re-encoded. With GD, strip metadata from private photos too.
    $canReencode = function_exists('imagewebp') && (imagetypes() & IMG_WEBP);
    if (!$pdf && $bucket === 'media' && !$canReencode) throw new ApiError(503,'image_processing_unavailable');
    if (!$pdf && $canReencode) {
        $image = @imagecreatefromstring(file_get_contents($file['path']));
        if (!$image) invalid('files','invalid_image');
        try {
            $maxEdge=setting('PHOTO_OUTPUT_EDGE',2048,320,4096);
            if (max($width,$height)>$maxEdge) {
                $ratio=$maxEdge/max($width,$height);
                $scaled=imagescale($image,max(1,(int)round($width*$ratio)),max(1,(int)round($height*$ratio)));
                if (!$scaled) throw new RuntimeException('Image resize failed');
                imagedestroy($image);
                $image=$scaled;
                $width=imagesx($image);
                $height=imagesy($image);
            }
            imagealphablending($image,false);
            imagesavealpha($image,true);
            if (!imagewebp($image,$dest,84) || !is_file($dest) || !filesize($dest)) throw new RuntimeException('Image write failed');
            $bytes = filesize($dest);
            if ($bytes > setting('MAX_FILE_BYTES', 8388608, 1024, 33554432)) throw new ApiError(413,'file_too_large');
            $mime = 'image/webp';
        } catch (Throwable $e) {
            if (is_file($dest)) unlink($dest);
            throw $e;
        } finally { imagedestroy($image); }
    } elseif (!move_uploaded_file($file['path'], $dest)) {
        throw new RuntimeException('Upload write failed');
    }
    @chmod($dest,0600);
    return ['storage_key'=>$key,'mime'=>$mime,'bytes'=>$bytes,'width'=>$width,'height'=>$height];
}

function removeFile(string $bucket, string $key): void {
    $file = filePath($bucket,$key);
    if (is_file($file) && !@unlink($file)) audit('file_cleanup_failed',['bucket'=>$bucket]);
}

function sendFile(array $row, string $bucket): never {
    $path = filePath($bucket,$row['storage_key']);
    if (!is_file($path) || is_link($path)) throw new ApiError(404,'not_found');
    $handle = fopen($path,'rb');
    if (!$handle) throw new ApiError(404,'not_found');
    header('Content-Type: ' . $row['mime']);
    header('Content-Length: ' . filesize($path));
    if ($bucket === 'requests') {
        $extension = ['application/pdf'=>'pdf','image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'][$row['mime']] ?? 'bin';
        header('Content-Disposition: attachment; filename="document.' . $extension . '"');
    }
    fpassthru($handle);
    fclose($handle);
    exit;
}
