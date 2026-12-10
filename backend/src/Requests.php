<?php
declare(strict_types=1);

const REQUEST_KINDS = ['contact','consignment','custom-search','rental'];

function contactData(array $input, bool $phoneRequired = false): array {
    $phone=strField($input,'phone',32,$phoneRequired);
    if ($phone !== null && (!preg_match('/^\+?[0-9 .()\-]+$/D',$phone) || !preg_match('/^\d{7,15}$/D',preg_replace('/\D/','',$phone)))) {
        invalid('phone');
    }
    return ['first_name'=>strField($input,'firstName',100,true),'last_name'=>strField($input,'lastName',100,true),
        'email'=>emailField($input),'phone'=>$phone,'company'=>strField($input,'company',150)];
}

function requestPayload(string $kind,array $data): array {
    $common=['language','website','privacyAcknowledged'];
    $lang=choice($data,'language',['fr','fr-FR','pt-PT'],true);
    $record=['language'=>$lang==='fr'?'fr-FR':$lang,'kind'=>$kind];
    if (boolField($data,'privacyAcknowledged') && env('PRIVACY_NOTICE_VERSION') !== '') {
        $record+=['notice_version'=>substr(env('PRIVACY_NOTICE_VERSION'),0,40),'acknowledged_at'=>gmdate('Y-m-d H:i:s')];
    }
    $details=[];
    if ($kind==='consignment') {
        allowed($data,[...$common,'vehicle','owner','notes']);
        $owner=objectValue($data['owner']??null,'owner');
        allowed($owner,['ownerType','firstName','lastName','email','phone','company','city','country']);
        $ownerType=choice($owner,'ownerType',['private','professional'],true);
        $record+=contactData($owner,true)+['city'=>strField($owner,'city',120,true),'country'=>choice($owner,'country',['FR','PT','other'],true)];
        $record['company']=$ownerType==='professional'?strField($owner,'company',150,true):null;
        $vehicle=objectValue($data['vehicle']??null,'vehicle');
        $category=choice($vehicle,'category',CATEGORIES,true);
        $extra=match($category) {
            'cars','vans'=>['trim','mileage','fuel','gearbox','engine'],
            'trucks'=>['mileage','engine','gearbox'],
            'equipment'=>['equipmentType','hours','engine'],
        };
        allowed($vehicle,['category','make','model','year','condition','price',...$extra]);
        $year=decimal($vehicle,'year',(int)gmdate('Y')+1,true);
        if ($year===null || (int)$year<1886) invalid('year');
        $record['category']=$category;
        $details=['ownerType'=>$ownerType,'vehicle'=>[
            'make'=>strField($vehicle,'make',100,true),'model'=>strField($vehicle,'model',100,true),'year'=>(int)$year,
            'condition'=>choice($vehicle,'condition',['veryGood','good','fair','repair'],true),'price'=>decimal($vehicle,'price'),
        ]];
        foreach ($extra as $key) {
            $details['vehicle'][$key]=match($key) {
                'mileage','hours'=>decimal($vehicle,$key,4294967295,true),
                'fuel'=>choice($vehicle,$key,['petrol','diesel','hybrid','electric','other']),
                'gearbox'=>choice($vehicle,$key,['manual','automatic','other']),
                default=>strField($vehicle,$key,120),
            };
        }
        $notes=objectValue($data['notes']??[],'notes');
        allowed($notes,['description','defects','additional']);
        foreach (['description','defects','additional'] as $key) $details['notes'][$key]=strField($notes,$key,3000);
    } elseif ($kind==='custom-search') {
        allowed($data,[...$common,'category','preferences','criteria','budget','project','references','contact']);
        $category=choice($data,'category',[...CATEGORIES,'other'],true);
        $record['category']=$category;
        $contact=objectValue($data['contact']??null,'contact');
        allowed($contact,['profile','firstName','lastName','company','email','phone','city','country','countryOther','contactMethod']);
        $profile=choice($contact,'profile',['personal','professional'],true);
        $country=choice($contact,'country',['FR','PT','other'],true);
        $record+=contactData($contact,true)+['city'=>strField($contact,'city',120),
            'country'=>$country==='other'?strField($contact,'countryOther',120,true):$country];
        $record['company']=$profile==='professional'?strField($contact,'company',150,true):null;
        $details=['profile'=>$profile,'contactMethod'=>choice($contact,'contactMethod',['email','phone'])];
        $prefs=objectValue($data['preferences']??[],'preferences');
        allowed($prefs,['condition','usage','vehicleType']);
        $details['preferences']=['condition'=>choice($prefs,'condition',['new','used']),'usage'=>choice($prefs,'usage',['personal','professional']),
            'vehicleType'=>strField($prefs,'vehicleType',120)];
        $keys=match($category) {
            'cars'=>['yearMin','yearMax','distance','trim','body','fuel','engine','gearbox','power','color','equipment'],
            'vans'=>['yearMin','yearMax','distance','engine','volume','payload','dimensions','seats'],
            'trucks'=>['yearMin','yearMax','distance','axles','grossWeight','euro','power','body','equipment'],
            'equipment'=>['yearMin','yearMax','hours','weight','power','lifting','accessories','equipment'],
            'other'=>[],
        };
        $criteria=objectValue($data['criteria']??[],'criteria');
        allowed($criteria,['make','model',...$keys]);
        $details['criteria']=[];
        foreach ($criteria as $key=>$unused) {
            $details['criteria'][$key]=match($key) {
                'yearMin','yearMax'=>decimal($criteria,$key,(int)gmdate('Y')+1,true),
                'distance','hours','power','payload','seats','grossWeight','weight','lifting'=>decimal($criteria,$key,4294967295,true),
                'volume'=>decimal($criteria,$key,99999999.99),
                'fuel'=>choice($criteria,$key,['petrol','diesel','hybrid','electric','other']),
                'gearbox'=>choice($criteria,$key,['manual','automatic','other']),
                default=>strField($criteria,$key,1000),
            };
        }
        foreach (['yearMin','yearMax'] as $key) if (isset($details['criteria'][$key]) && (int)$details['criteria'][$key]<1886) invalid($key);
        rangeCheck($details['criteria']['yearMin']??null,$details['criteria']['yearMax']??null,'yearMax');
        $budget=objectValue($data['budget']??[],'budget');
        allowed($budget,['currency','minimum','maximum','flexible','tax']);
        choice($budget,'currency',['EUR'],true);
        $record['budget_min']=decimal($budget,'minimum');
        $record['budget_max']=decimal($budget,'maximum');
        rangeCheck($record['budget_min'],$record['budget_max'],'maximum');
        $details['budget']=['currency'=>'EUR','tax'=>choice($budget,'tax',['ht','ttc']),
            'flexible'=>isset($budget['flexible'])?boolField($budget,'flexible'):null];
        $project=objectValue($data['project']??[],'project');
        allowed($project,['deadline','destination','destinationOther','details','essential','alternatives']);
        $destination=choice($project,'destination',['FR','PT','other']);
        $details['project']=['destination'=>$destination==='other'?strField($project,'destinationOther',120,true):$destination,
            'deadline'=>strField($project,'deadline',120)];
        foreach (['details','essential','alternatives'] as $key) $details['project'][$key]=strField($project,$key,2500);
        $refs=$data['references']??[];
        if (!is_array($refs) || !array_is_list($refs) || count($refs)>5) invalid('references');
        foreach ($refs as $ref) {
            if (!is_string($ref) || strlen($ref)>2048 || !filter_var($ref,FILTER_VALIDATE_URL) ||
                !in_array(parse_url($ref,PHP_URL_SCHEME),['http','https'],true)) invalid('references');
        }
        $details['references']=array_values(array_unique($refs));
    } else {
        allowed($data,[...$common,'firstName','lastName','email','phone','company','service','subject','message','vehicle','rental',
            ...($kind==='rental'?['offerId','vehicleId','startDate','endDate','customerType','additionalInformation','reference','slug']:[])]);
        $record+=contactData($data);
        $record['service']=choice($data,'service',['purchase','sale','rental','consignment','search','export','other'],$kind==='contact');
        $record['subject']=strField($data,'subject',180,$kind==='contact');
        $record['message']=strField($data,'message',2500,true);
        if (isset($data['vehicle'])) {
            $vehicle=objectValue($data['vehicle'],'vehicle');
            allowed($vehicle,['id','reference','slug','title','intent']);
            $id=decimal($vehicle,'id',9999999999,true)??invalid('id','required');
            $record['sale_offer_id']=$id;
            $details['intent']=choice($vehicle,'intent',['interest','information','export']);
        }
        if ($kind==='rental' || isset($data['rental'])) {
            if (isset($record['sale_offer_id'])) invalid('rental','conflicting_offer');
            $record['kind']='rental';
            $record['service']='rental';
            $rental=isset($data['rental'])?objectValue($data['rental'],'rental'):
                array_intersect_key($data,array_flip(['offerId','vehicleId','startDate','endDate','customerType','additionalInformation','reference','slug']));
            allowed($rental,['offerId','vehicleId','startDate','endDate','customerType','additionalInformation','reference','slug']);
            $record['rental_offer_id']=decimal($rental,'offerId',9999999999,true)??invalid('offerId','required');
            $details['vehicleId']=decimal($rental,'vehicleId',9999999999,true);
            $record['start_date']=dateField($rental,'startDate',true);
            $record['end_date']=dateField($rental,'endDate',true);
            $today=(new DateTimeImmutable('today',new DateTimeZone('Europe/Paris')))->format('Y-m-d');
            if ($record['start_date']<$today) invalid('startDate','past_date');
            if ($record['end_date']<$record['start_date']) invalid('endDate','invalid_range');
            $details['customerType']=choice($rental,'customerType',['private','business']);
            $details['additionalInformation']=strField($rental,'additionalInformation',2500);
        }
    }
    $record['details']=encode((object)$details);
    return $record;
}

function rangeCheck(?string $min, ?string $max,string $field): void {
    if ($min!==null && $max!==null && (float)$min>(float)$max) invalid($field,'invalid_range');
}

function validateOfferContext(array $record): void {
    if (isset($record['sale_offer_id'])) {
        $row=sql("SELECT o.id FROM sale_offers o JOIN vehicles v ON v.id=o.vehicle_id WHERE o.id=?
            AND o.status IN ('available','reserved') AND v.archived_at IS NULL AND o.published_at<=UTC_TIMESTAMP() FOR UPDATE",[$record['sale_offer_id']])->fetch();
        if (!$row) invalid('vehicle','offer_unavailable');
    }
    if (!isset($record['rental_offer_id'])) return;
    $row=sql('SELECT o.minimum_days,o.vehicle_id FROM rental_offers o JOIN vehicles v ON v.id=o.vehicle_id WHERE o.id=? AND ' . visibility(true) . ' FOR UPDATE',[$record['rental_offer_id']])->fetch();
    $vehicleId=json_decode($record['details'],true)['vehicleId'];
    if (!$row || ($vehicleId!==null && (string)$row['vehicle_id']!==(string)$vehicleId)) invalid('offerId','offer_unavailable');
    $days=(new DateTimeImmutable($record['start_date']))->diff(new DateTimeImmutable($record['end_date']))->days+1;
    if ($row['minimum_days']!==null && $days<(int)$row['minimum_days']) invalid('endDate','minimum_duration');
}

function submitRequest(string $kind): never {
    sameOrigin();
    rateLimit('public-forms',setting('FORM_RATE_LIMIT',12,1,1000),900);
    $data=body();
    if (strField($data,'website',500)!==null) {
        audit('honeypot_triggered');
        throw new ApiError(422,'submission_rejected');
    }
    $record=requestPayload($kind,$data);
    allowed($_FILES,$kind==='consignment'?['photos','documents']:[]);
    $uploads=[];
    $size=0;
    foreach (['photos'=>[8,8388608,false],'documents'=>[3,5242880,true]] as $key=>[$max,$limit,$pdf]) {
        foreach (uploads($key,$max) as $file) {
            $size+=filesize($file['path']);
            if (filesize($file['path'])>$limit || $size>33554432) throw new ApiError(413,'file_too_large');
            $uploads[]=[$file,$pdf];
        }
    }
    if (count($uploads)>setting('MAX_FILE_COUNT',12,1,20)) invalid('files','too_many_files');
    $identity=$record;
    unset($identity['acknowledged_at']);
    $hashes=array_map(fn($entry)=>hash_file('sha256',$entry[0]['path']),$uploads);
    // Duplicate submits within a 10-minute window share one database constraint.
    $fingerprint=hash_hmac('sha256',encode([$identity,$hashes,intdiv(time(),600)]),appKey());
    $id=bin2hex(random_bytes(16));
    $stored=[];
    try {
        foreach ($uploads as [$file,$pdf]) $stored[]=storeUpload($file,'requests',$pdf);
        atomic(function () use ($record,$id,$fingerprint,$stored) {
            validateOfferContext($record);
            writeRow('requests',$record+['id'=>$id,'fingerprint'=>$fingerprint]);
            foreach ($stored as $file) {
                unset($file['width'],$file['height']);
                writeRow('request_files',$file+['request_id'=>$id]);
            }
            sql('INSERT INTO notification_queue(request_id) VALUES(?)',[$id]);
        });
    } catch (Throwable $e) {
        foreach ($stored as $file) removeFile('requests',$file['storage_key']);
        if ($e instanceof PDOException && ($e->errorInfo[1]??null)===1062) throw new ApiError(409,'duplicate_request');
        if ($uploads) audit('request_upload_rejected');
        throw $e;
    }
    respond(['id'=>$id],201);
}

function requestById(string $kind,string $id): array {
    if (!preg_match('/^[a-f0-9]{32}$/D',$id)) throw new ApiError(404,'not_found');
    $row=expectRow(sql('SELECT * FROM requests WHERE id=? AND kind=?',[$id,$kind]));
    unset($row['fingerprint']);
    $row['details']=json_decode($row['details'],true);
    $row['files']=sql('SELECT id,mime,bytes FROM request_files WHERE request_id=? ORDER BY id',[$id])->fetchAll();
    return $row;
}

function adminRequests(string $method,string $kind,?string $id,int $actor): never {
    if ($id===null) {
        allowed($_GET,['page','limit','email']);
        [$page,$limit]=paging($_GET);
        $offset=($page-1)*$limit;
        $email=isset($_GET['email'])?emailField($_GET):null;
        $where='kind=?' . ($email===null?'':' AND email=?');
        $args=$email===null?[$kind]:[$kind,$email];
        $rows=sql("SELECT id,kind,first_name,last_name,email,status,created_at FROM requests WHERE $where ORDER BY created_at DESC,id DESC LIMIT $limit OFFSET $offset",$args)->fetchAll();
        respond($rows,200,['page'=>$page,'limit'=>$limit,'total'=>(int)sql("SELECT COUNT(*) FROM requests WHERE $where",$args)->fetchColumn()]);
    }
    $row=requestById($kind,$id);
    if ($method==='GET') respond($row);
    if ($method==='DELETE') {
        eraseRequest($id);
        audit('request_deleted',['admin'=>$actor,'id'=>$id]);
        respond(null,204);
    }
    $data=body();
    allowed($data,['status']);
    $specific=match($kind) {
        'consignment'=>['accepted','refused'], 'custom-search'=>['proposalSent'], default=>[],
    };
    $status=choice($data,'status',['new','inProgress','awaitingInformation','completed','archived',...$specific],true);
    sql('UPDATE requests SET status=? WHERE id=? AND kind=?',[$status,$id,$kind]);
    audit('request_status_changed',['admin'=>$actor,'id'=>$id,'status'=>$status]);
    respond(requestById($kind,$id));
}

function eraseRequest(string $id): void {
    $keys=atomic(function () use ($id) {
        if (!sql('SELECT id FROM requests WHERE id=? FOR UPDATE',[$id])->fetchColumn()) return [];
        $keys=sql('SELECT storage_key FROM request_files WHERE request_id=?',[$id])->fetchAll(PDO::FETCH_COLUMN);
        sql('DELETE FROM requests WHERE id=?',[$id]);
        return $keys;
    });
    foreach ($keys as $key) removeFile('requests',$key);
}
