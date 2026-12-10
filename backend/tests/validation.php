<?php
declare(strict_types=1);
require dirname(__DIR__) . '/src/bootstrap.php';

function check(bool $result, string $test): void {
    if (!$result) throw new RuntimeException($test);
}

function rejected(callable $fn, string $field): void {
    try { $fn(); }
    catch (ApiError $e) {
        check($e->status===422 && isset($e->fields[$field]),"Unexpected validation for $field");
        return;
    }
    throw new RuntimeException("Expected rejection for $field");
}

check(decimal(['price'=>'123.45'],'price')==='123.45','Decimal preserved');
rejected(fn()=>decimal(['price'=>'12.345'],'price'),'price');
rejected(fn()=>dateField(['date'=>'2027-02-29'],'date'),'date');
rejected(fn()=>emailField(['email'=>"test@example.test\nsecond@example.test"]),'email');
rejected(fn()=>catalogueQuery(false,['categorie'=>'equipment','fuel'=>'diesel']),'fuel');
rejected(fn()=>catalogueQuery(false,['priceMin'=>100,'priceMax'=>10]),'priceMax');
rejected(fn()=>catalogueQuery(true,['sort'=>'unknown']),'sort');
[$where,$args,$order]=catalogueQuery(false,['q'=>'20%_!','sort'=>'priceAsc']);
check(str_contains($where,'LIKE ?') && $args===['%20!%!_!!%','%20!%!_!!%'] && str_contains($order,'o.price'),'Prepared search and literal wildcards');
check(offerTransitions(false)['sold']===['archived'],'Sold status is terminal for publication');
check(offerTransitions(true)['draft']===['published','archived'],'Rental draft transitions');
check(password_verify('runner-test-value',hashPassword('runner-test-value')),'PHP password hashing');
$record=requestPayload('contact',[
    'firstName'=>'A','lastName'=>'B','email'=>'request@example.test','language'=>'fr','service'=>'other','subject'=>'Sujet','message'=>'Message',
]);
check($record['language']==='fr-FR' && $record['phone']===null,'Contact language/phone');
check(!isset($record['acknowledged_at']),'Acknowledgment remains optional');
echo "Validation, contrats et règles métier vérifiés.\n";
