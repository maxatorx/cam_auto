<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit(1);
require dirname(__DIR__) . '/src/bootstrap.php';

try {
    $command=$argv[1]??'';
    if ($command==='migrate') {
        migrate();
    } elseif ($command==='admin:create') {
        $email=emailField(['email'=>strtolower(trim($argv[2]??''))]);
        $password=rtrim((string)fgets(STDIN),"\r\n");
        if (strlen($password)<14 || strlen($password)>72) throw new RuntimeException('Use 14–72 bytes for the password.');
        sql('INSERT INTO admins(email,password_hash) VALUES(?,?)',[$email,hashPassword($password)]);
        fwrite(STDOUT,"Administrator created.\n");
    } elseif ($command==='notifications:send') {
        sendNotifications();
    } elseif ($command==='cleanup') {
        cleanup();
    } else {
        throw new RuntimeException('Commands: migrate, admin:create <email>, notifications:send, cleanup');
    }
} catch (Throwable $e) {
    fwrite(STDERR, $e instanceof PDOException ? "Database operation failed (SQLSTATE {$e->getCode()}). Check connection and migration state.\n" : $e->getMessage().PHP_EOL);
    exit(1);
}

function migrate(): void {
    withDatabaseLock('migrations',function () {
        db()->exec('CREATE TABLE IF NOT EXISTS schema_migrations(version VARCHAR(100) PRIMARY KEY, checksum CHAR(64) NOT NULL,
            applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
        foreach (glob(BACKEND_ROOT.'/database/migrations/*.sql') as $path) {
            $name=basename($path);
            $checksum=hash_file('sha256',$path);
            $existing=sql('SELECT checksum FROM schema_migrations WHERE version=?',[$name])->fetchColumn();
            if ($existing!==false) {
                if (!hash_equals($existing,$checksum)) throw new RuntimeException("Applied migration changed: $name");
                continue;
            }
            // Static migration files contain top-level statements without embedded delimiters.
            foreach (explode(';',file_get_contents($path)) as $statement) {
                if (trim($statement)!=='') db()->exec($statement);
            }
            sql('INSERT INTO schema_migrations(version,checksum) VALUES(?,?)',[$name,$checksum]);
            fwrite(STDOUT,"Applied $name\n");
        }
    });
}

function withDatabaseLock(string $name,callable $work): void {
    $lock='cam-auto:' . $name . ':' . substr(hash('sha256',env('DB_DSN')),0,32);
    if ((int)sql('SELECT GET_LOCK(?,0)',[$lock])->fetchColumn()!==1) throw new RuntimeException('Another operation already holds the database lock.');
    try { $work(); }
    finally { sql('SELECT RELEASE_LOCK(?)',[$lock]); }
}

function sendNotifications(): void {
    if (env('SMTP_HOST')==='' || !filter_var(env('MAIL_TO'),FILTER_VALIDATE_EMAIL) || !filter_var(env('MAIL_FROM'),FILTER_VALIDATE_EMAIL)) {
        throw new RuntimeException('SMTP configuration is incomplete.');
    }
    require BACKEND_ROOT.'/vendor/autoload.php';
    withDatabaseLock('notifications',function () {
        $rows=sql('SELECT n.request_id,n.attempts,r.kind,r.email FROM notification_queue n JOIN requests r ON r.id=n.request_id
            WHERE n.sent_at IS NULL AND n.next_attempt<=UTC_TIMESTAMP() AND n.attempts<10 ORDER BY n.next_attempt LIMIT 20')->fetchAll();
        foreach ($rows as $row) {
            try {
                $mail=new PHPMailer\PHPMailer\PHPMailer(true);
                $mail->isSMTP();
                $mail->Host=env('SMTP_HOST');
                $mail->Port=setting('SMTP_PORT',587,1,65535);
                $mail->Timeout=10;
                $mail->SMTPAuth=true;
                $mail->Username=env('SMTP_USER');
                $mail->Password=env('SMTP_PASSWORD');
                $mail->SMTPSecure=match(env('SMTP_ENCRYPTION','tls')) {
                    'tls'=>'tls','smtps'=>'ssl',default=>throw new RuntimeException('Invalid SMTP encryption')
                };
                $mail->CharSet='UTF-8';
                $mail->setFrom(env('MAIL_FROM'),'CAM AUTO');
                $mail->addAddress(env('MAIL_TO'));
                $mail->addReplyTo($row['email']);
                $mail->Subject='Nouvelle demande CAM AUTO';
                $mail->Body="Une demande de type {$row['kind']} a été enregistrée. Référence : {$row['request_id']}.";
                $mail->send();
                sql('UPDATE notification_queue SET sent_at=UTC_TIMESTAMP() WHERE request_id=?',[$row['request_id']]);
            } catch (Throwable) {
                $delay=min(86400,60*2**((int)$row['attempts']+1));
                sql('UPDATE notification_queue SET attempts=attempts+1,next_attempt=? WHERE request_id=?',
                    [gmdate('Y-m-d H:i:s',time()+$delay),$row['request_id']]);
                audit('smtp_failed',['id'=>$row['request_id']]);
            }
        }
    });
}

function cleanup(): void {
    withDatabaseLock('cleanup',function () {
        sql('DELETE FROM rate_limits WHERE window_start<?',[time()-86400]);
        $days=setting('RETENTION_DAYS',0,0,3650);
        if ($days>0) {
            $cutoff=gmdate('Y-m-d H:i:s',time()-$days*86400);
            foreach (sql('SELECT id FROM requests WHERE created_at<? ORDER BY created_at LIMIT 500',[$cutoff])->fetchAll(PDO::FETCH_COLUMN) as $id) {
                eraseRequest($id);
            }
        }
        foreach (['requests'=>'request_files','media'=>'vehicle_media'] as $bucket=>$table) {
            foreach (new DirectoryIterator(storageDir($bucket)) as $file) {
                if (!$file->isFile() || $file->isLink() || $file->getMTime()>time()-86400) continue;
                $key=$file->getFilename();
                if (preg_match('/^[a-f0-9]{48}$/D',$key) && !sql("SELECT id FROM $table WHERE storage_key=?",[$key])->fetchColumn()) {
                    removeFile($bucket,$key);
                }
            }
        }
    });
}
