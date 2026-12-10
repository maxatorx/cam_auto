<?php
declare(strict_types=1);

function writeRow(string $table, array $data, ?int $id = null): int {
    // All keys and table names are built by server-side field maps.
    if (!$data) return $id ?? throw new LogicException('Empty insert');
    $columns = array_keys($data);
    if ($id === null) {
        sql("INSERT INTO $table (" . implode(',',array_map(fn($key)=>"`$key`",$columns)) . ') VALUES(' . sqlIn($columns) . ')',array_values($data));
        return (int)db()->lastInsertId();
    }
    sql("UPDATE $table SET " . implode(',',array_map(fn($key)=>"`$key`=?",$columns)) . ' WHERE id=?',[...array_values($data),$id]);
    return $id;
}

function translations(mixed $value, string $field, int $max): array {
    $values = objectValue($value,$field);
    allowed($values,['fr','pt-PT']);
    $out = [];
    foreach (['fr','pt-PT'] as $language) {
        if (array_key_exists($language,$values)) $out[$language] = strField($values,$language,$max);
    }
    return $out;
}

function adminVehicles(string $method, ?int $id, int $actor): never {
    if ($method === 'GET') {
        if ($id !== null) respond(hydrateVehicles([expectRow(sql('SELECT * FROM vehicles WHERE id=?',[$id]))],false)[$id]);
        allowed($_GET,['page','limit']);
        [$page,$limit]=paging($_GET);
        $offset=($page-1)*$limit;
        respond(array_values(hydrateVehicles(sql("SELECT * FROM vehicles ORDER BY id DESC LIMIT $limit OFFSET $offset")->fetchAll(),false)),200,
            ['page'=>$page,'limit'=>$limit,'total'=>(int)sql('SELECT COUNT(*) FROM vehicles')->fetchColumn()]);
    }
    $data = body();
    allowed($data,['category','make','model','trim','year','firstRegistration','condition','conditionGrade','archived','description','specifications','editorial']);
    $saved = atomic(function () use ($data,$id) {
        $current = $id === null ? [] : expectRow(sql('SELECT * FROM vehicles WHERE id=? FOR UPDATE',[$id]));
        $fields = [];
        foreach (['make'=>100,'model'=>100,'trim'=>120] as $key=>$max) {
            if ($id === null || array_key_exists($key,$data)) $fields[$key]=strField($data,$key,$max,$key !== 'trim');
        }
        if ($id === null || array_key_exists('category',$data)) $fields['category']=choice($data,'category',CATEGORIES,true);
        $category=$fields['category'] ?? $current['category'];
        if ($current && $current['category'] !== $category && (
            sql('SELECT id FROM sale_offers WHERE vehicle_id=? LIMIT 1',[$id])->fetchColumn()
            || sql('SELECT id FROM rental_offers WHERE vehicle_id=? LIMIT 1',[$id])->fetchColumn())) throw new ApiError(409,'category_locked');
        if (array_key_exists('year',$data)) {
            $fields['year']=decimal($data,'year',(int)gmdate('Y')+1,true);
            if ($fields['year'] !== null && (int)$fields['year'] < 1886) invalid('year');
        }
        if (array_key_exists('firstRegistration',$data)) $fields['first_registration']=dateField($data,'firstRegistration');
        if (array_key_exists('condition',$data)) $fields['vehicle_condition']=choice($data,'condition',['new','used']);
        if (array_key_exists('conditionGrade',$data)) $fields['condition_grade']=choice($data,'conditionGrade',['veryGood','good','fair']);
        $condition = array_key_exists('vehicle_condition',$fields) ? $fields['vehicle_condition'] : ($current['vehicle_condition'] ?? null);
        if ($condition !== 'used') {
            if (isset($fields['condition_grade'])) invalid('conditionGrade','incompatible_condition');
            $fields['condition_grade']=null;
        }
        if (array_key_exists('archived',$data)) $fields['archived_at']=boolField($data,'archived') ? gmdate('Y-m-d H:i:s') : null;
        $spec=objectValue($data['specifications'] ?? [],'specifications');
        $road=['mileage','engine','fuel','transmission','power','body','drivetrain','doors','seats','exteriorColor'];
        $keys=match($category) {
            'cars'=>$road, 'vans'=>[...$road,'cargoVolume','cargoDimensions','payload','grossWeight'],
            'trucks'=>['mileage','engine','power','axles','grossWeight','combinedWeight','payload','euro','truckType','transmission'],
            'equipment'=>['equipmentType','hours','engine','power','operatingWeight','dimensions','liftingCapacity'],
        };
        allowed($spec,$keys);
        if ($current && $category !== $current['category']) {
            foreach (SPEC_COLUMNS as $column) $fields[$column]=null;
            sql('UPDATE vehicle_translations SET exterior_color=NULL WHERE vehicle_id=?',[$id]);
        }
        $enums=[
            'fuel'=>['petrol','diesel','hybrid','electric'],'transmission'=>['manual','automatic'],'drivetrain'=>['fwd','rwd','awd'],
            'body'=>['hatchback','saloon','suv','estate','coupe','panelVan','pickup','refrigerated'],
            'axles'=>['4x2','6x2','6x4','8x4'],'euro'=>['Euro 5','Euro 6'],
            'truckType'=>['tractor','boxTruck','tipper','flatbed'],'equipmentType'=>['excavator','loader','telehandler','compactor'],
        ];
        foreach (array_intersect_key(SPEC_COLUMNS,$spec) as $key=>$column) {
            $fields[$column]=isset($enums[$key]) ? choice($spec,$key,$enums[$key]) : match($key) {
                'engine','dimensions','cargoDimensions'=>strField($spec,$key,$key==='engine'?100:120),
                'cargoVolume'=>decimal($spec,$key,99999999.99),
                'doors','seats'=>decimal($spec,$key,65535,true),
                default=>decimal($spec,$key,4294967295,true),
            };
        }
        $saved=writeRow('vehicles',$fields,$id);
        foreach (['description'=>[$data,8000],'exteriorColor'=>[$spec,100]] as $key=>[$source,$max]) {
            if (!array_key_exists($key,$source)) continue;
            $column=$key==='description'?'description':'exterior_color';
            foreach (translations($source[$key],$key,$max) as $language=>$value) {
                sql("INSERT INTO vehicle_translations(vehicle_id,language,$column) VALUES(?,?,?) ON DUPLICATE KEY UPDATE $column=?",[$saved,$language,$value,$value]);
            }
        }
        if (array_key_exists('editorial',$data)) writeEditorial($saved,objectValue($data['editorial'],'editorial'));
        if (!empty($fields['archived_at'])) {
            sql("UPDATE sale_offers SET status='archived' WHERE vehicle_id=? AND status IN ('available','reserved','unavailable')",[$saved]);
            sql("UPDATE rental_offers SET status='archived' WHERE vehicle_id=? AND status='published'",[$saved]);
        }
        return $saved;
    });
    audit('vehicle_write',['admin'=>$actor,'id'=>$saved]);
    respond(hydrateVehicles([expectRow(sql('SELECT * FROM vehicles WHERE id=?',[$saved]))],false)[$saved],$id===null?201:200);
}

function offerTransitions(bool $rental): array {
    return $rental ? ['draft'=>['published','archived'],'published'=>['paused','archived'],'paused'=>['published','archived'],'archived'=>[]]
        : ['draft'=>['available','archived'],'available'=>['reserved','sold','unavailable','archived'],
           'reserved'=>['available','sold','unavailable','archived'],'unavailable'=>['available','archived'],
           'sold'=>['archived'],'archived'=>[]];
}

function adminOffers(bool $rental, string $method, ?int $id, int $actor): never {
    $table=offerTable($rental);
    if ($method==='GET') {
        if ($id !== null) respond(offerPayloads([expectRow(sql("SELECT * FROM $table WHERE id=?",[$id]))],$rental,false)[0]);
        allowed($_GET,['page','limit']);
        [$page,$limit]=paging($_GET);
        $offset=($page-1)*$limit;
        respond(offerPayloads(sql("SELECT * FROM $table ORDER BY id DESC LIMIT $limit OFFSET $offset")->fetchAll(),$rental,false),200,
            ['page'=>$page,'limit'=>$limit,'total'=>(int)sql("SELECT COUNT(*) FROM $table")->fetchColumn()]);
    }
    $data=body();
    allowed($data,['vehicleId','slug','reference','status',...($rental?['pricing','terms','information']:['price','priceBasis','location','featured'])]);
    if ($id !== null) allowed($data,array_values(array_diff(array_keys($data),['vehicleId','slug'])));
    $saved=atomic(function () use ($rental,$table,$id,$data) {
        $vehicleId=$id===null ? decimal($data,'vehicleId',9999999999,true)
            : expectRow(sql("SELECT vehicle_id FROM $table WHERE id=?",[$id]))['vehicle_id'];
        if (!$vehicleId) invalid('vehicleId','required');
        $vehicle=expectRow(sql('SELECT archived_at,sold_at FROM vehicles WHERE id=? FOR UPDATE',[$vehicleId]));
        $current=$id===null?[]:expectRow(sql("SELECT * FROM $table WHERE id=? FOR UPDATE",[$id]));
        $transitions=offerTransitions($rental);
        $old=$current['status'] ?? 'draft';
        $status=choice($data,'status',array_keys($transitions)) ?? $old;
        if ($status!==$old && !in_array($status,$transitions[$old],true)) throw new ApiError(409,'status_transition');
        $active=$rental ? $status==='published' : in_array($status,['available','reserved'],true);
        if ($active && ($vehicle['archived_at'] || $vehicle['sold_at'])) {
            throw new ApiError(409,'vehicle_not_publishable');
        }
        if ($active) {
            $activeSql=$rental ? "status='published'" : "status IN ('available','reserved')";
            if (sql("SELECT id FROM $table WHERE vehicle_id=? AND $activeSql AND id<>? LIMIT 1",[$vehicleId,$id??0])->fetchColumn()) {
                throw new ApiError(409,'active_offer_exists');
            }
        }
        $fields=['status'=>$status];
        if ($id===null) {
            $slug=strField($data,'slug',180,true);
            if (!preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D',$slug)) invalid('slug');
            $fields += ['vehicle_id'=>$vehicleId,'slug'=>$slug];
        }
        if ($active && empty($current['published_at'])) $fields['published_at']=gmdate('Y-m-d H:i:s');
        if (array_key_exists('reference',$data)) $fields['reference']=strField($data,'reference',80);
        if (!$rental) {
            $price=array_key_exists('price',$data)?decimal($data,'price'):($current['price']??null);
            $basis=choice($data,'priceBasis',['includingTax','excludingTax','onRequest']) ?? ($current['price_basis']??'onRequest');
            if (($basis==='onRequest') !== ($price===null)) invalid('price','incompatible_price_basis');
            $fields += ['price'=>$price,'price_basis'=>$basis];
            if (array_key_exists('location',$data)) $fields['location']=strField($data,'location',120);
            if (array_key_exists('featured',$data)) $fields['featured']=(int)boolField($data,'featured');
        } else {
            if (array_key_exists('terms',$data)) {
                $terms=objectValue($data['terms'],'terms');
                $termsText=['documents','pickup','return','insurance','restrictions','use','delivery','fees'];
                allowed($terms,['minimumDays','deposit','includedKm','extraKmPrice',...$termsText]);
                foreach (['minimumDays'=>['minimum_days',65535,true],'deposit'=>['deposit',9999999999.99,false],
                    'includedKm'=>['included_km',4294967295,true],'extraKmPrice'=>['extra_km_price',9999999999.99,false]] as $key=>[$column,$max,$whole]) {
                    $fields[$column]=decimal($terms,$key,$max,$whole);
                }
                $translated=[];
                foreach ($termsText as $key) if (isset($terms[$key])) $translated[$key]=translations($terms[$key],$key,3000);
                $fields['terms']=encode((object)$translated);
            }
            if (isset($data['information'])) $fields['information']=encode(translations($data['information'],'information',4000));
        }
        try { $saved=writeRow($table,$fields,$id); }
        catch (PDOException $e) { if (($e->errorInfo[1]??null)===1062) throw new ApiError(409,'slug_exists'); throw $e; }
        if ($rental && array_key_exists('pricing',$data)) {
            if (!is_array($data['pricing']) || !array_is_list($data['pricing']) || count($data['pricing'])>3) invalid('pricing');
            $units=[];
            sql('DELETE FROM rental_rates WHERE offer_id=?',[$saved]);
            foreach ($data['pricing'] as $rate) {
                $rate=objectValue($rate,'pricing');
                allowed($rate,['unit','amount','tax','from']);
                $unit=choice($rate,'unit',['day','week','month'],true);
                if (isset($units[$unit])) invalid('unit','duplicate_unit');
                $units[$unit]=true;
                $amount=decimal($rate,'amount') ?? invalid('amount','required');
                sql('INSERT INTO rental_rates(offer_id,unit,amount,tax,from_price) VALUES(?,?,?,?,?)',
                    [$saved,$unit,$amount,choice($rate,'tax',['includingTax','excludingTax']),(int)boolField($rate,'from')]);
            }
        }
        if (!$rental && $status==='sold' && $old!=='sold') {
            sql('UPDATE vehicles SET sold_at=UTC_TIMESTAMP() WHERE id=?',[$vehicleId]);
            sql("UPDATE rental_offers SET status='paused' WHERE vehicle_id=? AND status='published'",[$vehicleId]);
        }
        return $saved;
    });
    audit('offer_write',['admin'=>$actor,'id'=>$saved,'mode'=>$rental?'rental':'sale']);
    respond(offerPayloads([expectRow(sql("SELECT * FROM $table WHERE id=?",[$saved]))],$rental,false)[0],$id===null?201:200);
}

function writeEditorial(int $id,array $editorial): void {
    allowed($editorial,['fr','pt-PT']);
    foreach ($editorial as $language=>$input) {
        $input=objectValue($input,'editorial');
        allowed($input,['descriptionSections','equipment','seo']);
        foreach (['descriptionSections'=>['description_sections',['condition','history','maintenance','highlights','additional'],2500],
            'seo'=>['seo',['title','description'],320],
            'equipment'=>['equipment',['comfort','safety','technology','exterior','interior','professional','accessories'],160]] as $key=>[$column,$keys,$max]) {
            if (!array_key_exists($key,$input)) continue;
            $values=objectValue($input[$key],$key);
            allowed($values,$keys);
            $clean=[];
            foreach ($values as $name=>$value) {
                if ($key==='equipment') {
                    if (!is_array($value) || !array_is_list($value) || count($value)>30) invalid($name);
                    $clean[$name]=array_map(fn($text)=>strField(['item'=>$text],'item',$max,true),$value);
                } else {
                    $clean[$name]=strField($values,$name,$max);
                }
            }
            $json=encode((object)$clean);
            sql("INSERT INTO vehicle_translations(vehicle_id,language,$column) VALUES(?,?,?) ON DUPLICATE KEY UPDATE $column=?",[$id,$language,$json,$json]);
        }
    }
}

function adminMediaUpload(int $vehicleId, int $actor, ?int $mediaId = null): never {
    if ((int)($_SERVER['CONTENT_LENGTH']??0)>setting('MAX_REQUEST_BYTES',67108864,1024,134217728)) throw new ApiError(413,'request_too_large');
    allowed($_POST,['alt']);
    allowed($_FILES,['photo']);
    $photo=uploads('photo',1)[0]??invalid('photo','required');
    $alt=isset($_POST['alt']) ? translations(decodeObject(strField($_POST,'alt',3000,true),'alt'),'alt',250) : null;
    $file=storeUpload($photo,'media');
    try {
        [$id,$previous]=atomic(function () use ($vehicleId,$file,$alt,$mediaId) {
            expectRow(sql('SELECT id FROM vehicles WHERE id=? FOR UPDATE',[$vehicleId]));
            if ($mediaId !== null) {
                $current=expectRow(sql('SELECT storage_key FROM vehicle_media WHERE id=? AND vehicle_id=? FOR UPDATE',[$mediaId,$vehicleId]));
                writeRow('vehicle_media',$file + ($alt===null?[]:['alt'=>encode($alt)]),$mediaId);
                return [$mediaId,$current['storage_key']];
            }
            $position=(int)sql('SELECT COALESCE(MAX(position),-1)+1 FROM vehicle_media WHERE vehicle_id=?',[$vehicleId])->fetchColumn();
            if ($position>=100) throw new ApiError(409,'media_limit');
            return [writeRow('vehicle_media',$file+['vehicle_id'=>$vehicleId,'position'=>$position,'alt'=>encode($alt??[])]),null];
        });
    } catch (Throwable $e) { removeFile('media',$file['storage_key']); throw $e; }
    if ($previous!==null) removeFile('media',$previous);
    audit($previous===null?'media_added':'media_replaced',['admin'=>$actor,'id'=>$id]);
    respond(['id'=>(string)$id],$previous===null?201:200);
}

function adminMedia(string $method,int $id,int $actor): never {
    if ($method==='GET') sendFile(expectRow(sql('SELECT storage_key,mime FROM vehicle_media WHERE id=?',[$id])),'media');
    if ($method==='DELETE') {
        $row=atomic(function () use ($id) {
            $vehicleId=expectRow(sql('SELECT vehicle_id FROM vehicle_media WHERE id=?',[$id]))['vehicle_id'];
            expectRow(sql('SELECT id FROM vehicles WHERE id=? FOR UPDATE',[$vehicleId]));
            $row=expectRow(sql('SELECT storage_key,position FROM vehicle_media WHERE id=? AND vehicle_id=? FOR UPDATE',[$id,$vehicleId]));
            sql('DELETE FROM vehicle_media WHERE id=?',[$id]);
            sql('UPDATE vehicle_media SET position=position-1 WHERE vehicle_id=? AND position>?',[$vehicleId,$row['position']]);
            return $row;
        });
        removeFile('media',$row['storage_key']);
        audit('media_deleted',['admin'=>$actor,'id'=>$id]);
        respond(null,204);
    }
    $data=body();
    allowed($data,['position','alt']);
    $fields=[];
    if (isset($data['position'])) $fields['position']=decimal($data,'position',99,true) ?? invalid('position');
    if (isset($data['alt'])) $fields['alt']=encode(translations($data['alt'],'alt',250));
    atomic(function () use ($id,$fields) {
        $target=expectRow(sql('SELECT vehicle_id FROM vehicle_media WHERE id=?',[$id]));
        expectRow(sql('SELECT id FROM vehicles WHERE id=? FOR UPDATE',[$target['vehicle_id']]));
        $media=sql('SELECT id FROM vehicle_media WHERE vehicle_id=? ORDER BY position,id FOR UPDATE',[$target['vehicle_id']])->fetchAll(PDO::FETCH_COLUMN);
        if (!in_array($id,array_map('intval',$media),true)) throw new ApiError(404,'not_found');
        if (isset($fields['position'])) {
            $media=array_values(array_filter($media,fn($item)=>(int)$item!==$id));
            array_splice($media,(int)$fields['position'],0,[$id]);
            foreach ($media as $position=>$mediaId) writeRow('vehicle_media',['position'=>$position],(int)$mediaId);
        }
        if (isset($fields['alt'])) writeRow('vehicle_media',['alt'=>$fields['alt']],$id);
    });
    audit('media_updated',['admin'=>$actor,'id'=>$id]);
    respond(null,204);
}
