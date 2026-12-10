<?php
declare(strict_types=1);

const CATEGORIES = ['cars','vans','trucks','equipment'];
const SPEC_COLUMNS = [
 'mileage'=>'mileage','hours'=>'hours','power'=>'power','seats'=>'seats','doors'=>'doors','engine'=>'engine',
 'fuel'=>'fuel','transmission'=>'transmission','body'=>'body','drivetrain'=>'drivetrain','axles'=>'axles','euro'=>'euro',
 'truckType'=>'truck_type','equipmentType'=>'equipment_type','grossWeight'=>'gross_weight','combinedWeight'=>'combined_weight',
 'operatingWeight'=>'operating_weight','payload'=>'payload','liftingCapacity'=>'lifting_capacity','cargoVolume'=>'cargo_volume',
 'cargoDimensions'=>'cargo_dimensions','dimensions'=>'dimensions',
];
const CATALOGUE_FACETS = ['make'=>'v.make','model'=>'v.model','condition'=>'v.vehicle_condition','engine'=>'v.engine','fuel'=>'v.fuel',
    'transmission'=>'v.transmission','body'=>'v.body','axles'=>'v.axles','euro'=>'v.euro','truckType'=>'v.truck_type','equipmentType'=>'v.equipment_type'];
const DAILY_RATE = "(SELECT rr.amount FROM rental_rates rr WHERE rr.offer_id=o.id AND rr.unit='day')";

function offerTable(bool $rental): string {
    return $rental ? 'rental_offers' : 'sale_offers';
}

function visibility(bool $rental): string {
    return $rental
        ? "v.archived_at IS NULL AND v.sold_at IS NULL AND o.status='published' AND o.published_at<=UTC_TIMESTAMP()"
        : "v.archived_at IS NULL AND o.status IN ('available','reserved','sold','unavailable') AND o.published_at<=UTC_TIMESTAMP()";
}

function mediaPublic(int $id): never {
    $sale = visibility(false);
    $rental = visibility(true);
    $row = expectRow(sql("SELECT m.storage_key,m.mime FROM vehicle_media m JOIN vehicles v ON v.id=m.vehicle_id
        WHERE m.id=? AND (EXISTS (SELECT 1 FROM sale_offers o WHERE o.vehicle_id=v.id AND $sale)
        OR EXISTS (SELECT 1 FROM rental_offers o WHERE o.vehicle_id=v.id AND $rental))",[$id]));
    sendFile($row,'media');
}

function sqlIn(array $ids): string {
    return implode(',',array_fill(0,count($ids),'?'));
}

function hydrateVehicles(array $rows, bool $public): array {
    if (!$rows) return [];
    $ids = array_column($rows,'id');
    $in = sqlIn($ids);
    $texts = $photos = [];
    foreach (sql("SELECT vehicle_id,language,description,exterior_color,description_sections,equipment,seo FROM vehicle_translations WHERE vehicle_id IN ($in)",$ids) as $row) {
        $texts[$row['vehicle_id']]['description'][$row['language']] = $row['description'];
        if ($row['exterior_color'] !== null) $texts[$row['vehicle_id']]['exteriorColor'][$row['language']] = $row['exterior_color'];
        $id=$row['vehicle_id'];
        $lang=$row['language'];
        foreach (json_decode($row['description_sections'] ?? '{}',true) as $key=>$value) $texts[$id]['descriptionSections'][$key][$lang]=$value;
        foreach (json_decode($row['seo'] ?? '{}',true) as $key=>$value) $texts[$id]['seo'][$key][$lang]=$value;
        foreach (json_decode($row['equipment'] ?? '{}',true) as $group=>$items) {
            foreach ($items as $index=>$value) $texts[$id]['equipment'][$group][$index][$lang]=$value;
        }
    }
    foreach (sql("SELECT id,vehicle_id,alt,width,height,position FROM vehicle_media WHERE vehicle_id IN ($in) ORDER BY position,id",$ids) as $row) {
        $photos[$row['vehicle_id']][] = [
            'id'=>(string)$row['id'], 'src'=>($public ? '/api/v1/media/' : '/api/v1/admin/media/') . $row['id'],
            'alt'=>json_decode($row['alt'] ?? '{}'), 'width'=>(int)$row['width'], 'height'=>(int)$row['height'], 'position'=>(int)$row['position'],
        ];
    }
    $result = [];
    foreach ($rows as $row) {
        $id = $row['id'];
        $spec = [];
        foreach (SPEC_COLUMNS as $key=>$column) {
            if ($row[$column] !== null) $spec[$key] = is_numeric($row[$column]) && !in_array($key,['engine','cargoDimensions','dimensions'],true)
                ? (float)$row[$column] : $row[$column];
        }
        if (isset($texts[$id]['exteriorColor'])) $spec['exteriorColor'] = $texts[$id]['exteriorColor'];
        $result[$id] = [
            'id'=>(string)$id,'category'=>$row['category'],'make'=>$row['make'],'model'=>$row['model'],'trim'=>$row['trim'],
            'year'=>$row['year'] === null ? null : (int)$row['year'],'firstRegistration'=>$row['first_registration'],
            'condition'=>$row['vehicle_condition'],'conditionGrade'=>$row['condition_grade'],
            'description'=>(object)($texts[$id]['description'] ?? []),'photos'=>$photos[$id] ?? [],'specifications'=>(object)$spec,
        ] + array_intersect_key($texts[$id] ?? [],array_flip(['descriptionSections','equipment','seo']))
            + ($public ? [] : ['archivedAt'=>$row['archived_at'],'soldAt'=>$row['sold_at']]);
    }
    return $result;
}

function paging(array $query): array {
    $max = setting('API_PAGE_MAX',50,1,100);
    return [max(1,(int)(decimal($query,'page',100000,true) ?? 1)),max(1,(int)(decimal($query,'limit',$max,true) ?? min(12,$max)))];
}

function catalogueQuery(bool $rental, array $query): array {
    $price = $rental ? DAILY_RATE : 'o.price';
    $facets = CATALOGUE_FACETS;
    $numbers = ['priceMin'=>[$price,'>='],'priceMax'=>[$price,'<='],'yearMin'=>['v.year','>='],'yearMax'=>['v.year','<='],
        'mileageMax'=>['v.mileage','<='],'powerMin'=>['v.power','>='],'grossWeightMax'=>['v.gross_weight','<='],
        'hoursMax'=>['v.hours','<='],'operatingWeightMax'=>['v.operating_weight','<='],'seatsMin'=>['v.seats','>='],
        'cargoVolumeMin'=>['v.cargo_volume','>='],'payloadMin'=>['v.payload','>=']];
    allowed($query,[...array_keys($facets),...array_keys($numbers),'categorie','q','sort','page','limit','status']);
    $where = [visibility($rental)];
    $params = [];
    $category = choice($query,'categorie',CATEGORIES);
    $road=['cars','vans'];
    $powered=[...$road,'trucks'];
    $scoped=['mileageMax'=>$powered,'engine'=>$rental?CATEGORIES:$powered,'fuel'=>$road,'transmission'=>$road,
        'powerMin'=>$road,'body'=>$road,'axles'=>['trucks'],'grossWeightMax'=>['trucks'],'euro'=>['trucks'],'truckType'=>['trucks'],
        'equipmentType'=>['equipment'],'hoursMax'=>['equipment'],'operatingWeightMax'=>['equipment'],
        'seatsMin'=>$road,'cargoVolumeMin'=>['vans'],'payloadMin'=>['vans']];
    $rentalOnly=['seatsMin','cargoVolumeMin','payloadMin'];
    $rentalKeys=['make','model','priceMin','priceMax','engine','transmission','body','truckType','equipmentType',
        'operatingWeightMax',...$rentalOnly];
    foreach (array_intersect(array_keys($query),[...array_keys($facets),...array_keys($numbers)]) as $key) {
        if (($rental && !in_array($key,$rentalKeys,true)) || (!$rental && in_array($key,$rentalOnly,true))
            || (isset($scoped[$key]) && !in_array($category,$scoped[$key],true))) invalid($key,'filter_unavailable');
    }
    if ($category !== null) { $where[]='v.category=?'; $params[]=$category; }
    $status = choice($query,'status',$rental ? ['published'] : ['available','reserved','sold','unavailable']);
    if ($status !== null) { $where[]='o.status=?'; $params[]=$status; }
    foreach ($facets as $key=>$column) {
        if (($v=strField($query,$key,100)) !== null) { $where[]="$column=?"; $params[]=$v; }
    }
    $ranges = [];
    foreach ($numbers as $key=>[$column,$operator]) {
        if (($v=decimal($query,$key)) !== null) { $where[]="$column $operator ?"; $params[]=$ranges[$key]=$v; }
    }
    foreach ([['priceMin','priceMax'],['yearMin','yearMax']] as [$min,$max]) {
        if (isset($ranges[$min],$ranges[$max]) && (float)$ranges[$min] > (float)$ranges[$max]) invalid($max,'invalid_range');
    }
    if (($keyword=strField($query,'q',120)) !== null) {
        foreach (array_slice(preg_split('/\s+/u',$keyword),0,12) as $word) {
            $where[]="(CONCAT_WS(' ',v.make,v.model,v.trim,o.reference,v.year) LIKE ? ESCAPE '!'
                OR EXISTS (SELECT 1 FROM vehicle_translations t WHERE t.vehicle_id=v.id AND t.description LIKE ? ESCAPE '!'))";
            $pattern='%' . strtr($word,['!'=>'!!','%'=>'!%','_'=>'!_']) . '%';
            array_push($params,$pattern,$pattern);
        }
    }
    $sorts = ['recent'=>'o.published_at DESC','priceAsc'=>"$price IS NULL,$price ASC",'priceDesc'=>"$price IS NULL,$price DESC"];
    if (!$rental) $sorts += ['yearDesc'=>'v.year DESC','mileageAsc'=>'v.mileage IS NULL,v.mileage','hoursAsc'=>'v.hours IS NULL,v.hours'];
    $sort = choice($query,'sort',array_keys($sorts)) ?? 'recent';
    return [implode(' AND ',$where),$params,$sorts[$sort] . ',o.id DESC'];
}

function catalogue(bool $rental, ?string $slug): never {
    $table = offerTable($rental);
    $from = " FROM $table o JOIN vehicles v ON v.id=o.vehicle_id WHERE ";
    if ($slug !== null) {
        $rows = [expectRow(sql("SELECT o.*" . $from . visibility($rental) . ' AND o.slug=?',[$slug]))];
        respond(offerPayloads($rows,$rental,true)[0]);
    }
    [$page,$limit] = paging($_GET);
    [$where,$params,$order] = catalogueQuery($rental,$_GET);
    $total = (int)sql('SELECT COUNT(*)' . $from . $where,$params)->fetchColumn();
    $pages = max(1,(int)ceil($total/$limit));
    $page = min($page,$pages);
    $offset = ($page-1)*$limit;
    $rows = sql("SELECT o.*" . $from . "$where ORDER BY $order LIMIT $limit OFFSET $offset",$params)->fetchAll();
    respond(offerPayloads($rows,$rental,true),200,compact('page','limit','total','pages') + catalogueFacets($rental,$from,$_GET));
}

function catalogueFacets(bool $rental,string $from,array $query): array {
    $category=choice($query,'categorie',CATEGORIES);
    $basis=$from . visibility($rental) . ($category!==null?' AND v.category=?':'');
    $args=$category===null?[]:[$category];
    $keys=['make','model'];
    if (!$rental) $keys[]='condition';
    if (in_array($category,['cars','vans'],true)) $keys=[...$keys,'engine','transmission','body',...(!$rental?['fuel']:[])];
    if ($category==='trucks') $keys=[...$keys,'engine','truckType',...(!$rental?['axles','euro']:[])];
    if ($category==='equipment') $keys=[...$keys,'equipmentType',...($rental?['engine']:[])];
    $facets=[];
    foreach ($keys as $key) {
        $column=CATALOGUE_FACETS[$key];
        $facets[$key]=sql("SELECT DISTINCT $column" . $basis . " AND $column IS NOT NULL AND $column<>'' ORDER BY $column LIMIT 100",$args)->fetchAll(PDO::FETCH_COLUMN);
    }
    $models=[];
    if (($make=strField($query,'make',100))!==null) {
        $models[$make]=sql('SELECT DISTINCT v.model' . $basis . ' AND v.make=? ORDER BY v.model LIMIT 100',[...$args,$make])->fetchAll(PDO::FETCH_COLUMN);
    } else {
        foreach (sql('SELECT DISTINCT v.make,v.model' . $basis . ' ORDER BY v.make,v.model LIMIT 500',$args) as $row) {
            $models[$row['make']][]=$row['model'];
        }
    }
    $price=$rental?DAILY_RATE:'o.price';
    return ['facets'=>(object)$facets,'modelsByMake'=>(object)$models,
        'hasPrices'=>(bool)sql('SELECT 1' . $basis . " AND $price IS NOT NULL LIMIT 1",$args)->fetchColumn()];
}

function offerPayloads(array $rows, bool $rental, bool $public): array {
    if (!$rows) return [];
    $ids = array_values(array_unique(array_column($rows,'vehicle_id')));
    $vehicles = hydrateVehicles(sql('SELECT * FROM vehicles WHERE id IN (' . sqlIn($ids) . ')',$ids)->fetchAll(),$public);
    $rates = [];
    if ($rental) {
        $offerIds = array_column($rows,'id');
        foreach (sql('SELECT * FROM rental_rates WHERE offer_id IN (' . sqlIn($offerIds) . ") ORDER BY FIELD(unit,'day','week','month')",$offerIds) as $rate) {
            $rates[$rate['offer_id']][] = ['unit'=>$rate['unit'],'amount'=>(float)$rate['amount'],'tax'=>$rate['tax'],'from'=>(bool)$rate['from_price']];
        }
    }
    return array_map(static function (array $row) use ($vehicles,$rates,$rental) {
        $offer = ['id'=>(string)$row['id'],'vehicleId'=>(string)$row['vehicle_id'],'slug'=>$row['slug'],'status'=>$row['status'],
            'reference'=>$row['reference'],'publishedAt'=>$row['published_at'],'updatedAt'=>$row['updated_at']];
        if ($rental) {
            $terms = (array)json_decode($row['terms'] ?? '{}',true);
            foreach (['minimumDays'=>'minimum_days','deposit'=>'deposit','includedKm'=>'included_km','extraKmPrice'=>'extra_km_price'] as $key=>$column) {
                if ($row[$column] !== null) $terms[$key] = (float)$row[$column];
            }
            $offer += ['pricing'=>$rates[$row['id']] ?? [],'terms'=>(object)$terms,'information'=>json_decode($row['information'] ?? '{}'),'createdAt'=>$row['created_at']];
        } else {
            $offer += ['price'=>$row['price'] === null ? null : (float)$row['price'],'priceBasis'=>$row['price_basis'],
                'location'=>$row['location'],'featured'=>(bool)$row['featured']];
        }
        return ['vehicle'=>$vehicles[$row['vehicle_id']], 'offer'=>$offer];
    },$rows);
}
