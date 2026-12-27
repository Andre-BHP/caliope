"""De que mundo es cada poema: cuenta en su texto las palabras de nueve temas que se pueden ver en un planeta.

Uso:  .venv/Scripts/python -X utf8 herramientas/climas.py
Entrada y salida: public/datos/galaxia.json (campo c: dos cifras, primer y segundo tema) y
public/datos/textos/*.json (campo c: las palabras del poema que lo decidieron, tal como estan en el).
Se corre despues de posiciones.py. No usa modelos ni red: solo estas listas, que cualquiera puede leer.

Cada tema se compara con lo normal en su idioma («luz» sale en casi todo poema en espanol): gana el que
mas se sale de lo comun. Un poema sin ninguna de estas palabras toma los temas de su vecino mas cercano.
"""
from __future__ import annotations

import collections
import functools
import json
import re
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
TEMAS = ["fuego", "agua", "noche", "luz", "flor", "bosque", "hielo", "piedra", "viento"]

# Raices sin acentos. Con * cualquier terminacion; sin *, la palabra exacta.
LISTAS = {
    "es": {
        "fuego": "fuego* llama llamas hoguera* incendi* brasa* ceniza* arde arden ardia* ardiente* ardor* arder quema* volcan* infiern* sangr* encendid* abrasa*",
        "agua": "mar mares ola olas agua aguas rio rios onda ondas fuente fuentes lago* playa* nave naves barc* naveg* espuma* arroyo* oceano* lluvia* marin* ribera* orilla*",
        "noche": "noche* sombra* sombri* oscur* obscur* luna estrella* tiniebla* negro negra negros negras nocturn* luto sueno suenos lobreg*",
        "luz": "luz luces sol soles aurora* alba dia oro dorad* rayo rayos cielo cielos resplandor* brill* fulgor* claridad* celest* lumbre*",
        "flor": "flor flores rosa rosas jardin* azucena* lirio* clavel* primavera* petal* perfum* abril mayo azahar* jazmin* violeta* abeja* mariposa* nardo*",
        "bosque": "bosque* arbol* selva* hoja hojas rama ramas prado* campo campos hierba* yerba* monte montes pampa* trigo* maiz* pino pinos encina* valle* ave aves pajar* ruisenor* pasto* gaucho*",
        "hielo": "nieve* hielo* helad* invierno* frio fria frios escarcha* nevad* glacial* blanc*",
        "piedra": "piedra* roca* tumba* sepulcr* marmol* polvo* tierra* desierto* arena* muro* ruina* losa* cumbre* sierra* montana* hierro* castill* espada* lanza*",
        "viento": "viento* aire* nube nubes tempestad* tormenta* brisa* huracan* aquilon* cefiro* trueno* vuelo* vuela* ala alas soplo* relampago*",
    },
    "en": {
        "fuego": "fire* flame* burn* blaz* ember* ash ashes hell hot heat blood* furnace* smoke* ablaze kindle*",
        "agua": "sea seas wave* water* river* ocean* stream* shore* ship* sail* foam* lake* rain* brook* fountain* tide* tempest-tost mermaid*",
        "noche": "night* dark* shadow* moon* star stars midnight black shade* dream* gloom* dusk* raven* sable",
        "luz": "light* sun* dawn* gold* bright* shine* shining shiny heaven* sky skies day beam* radian* glor* morning* glow* angel*",
        "flor": "flower* rose roses lil* bloom* blossom* garden* spring* bee bees daffodil* violet* perfum* petal* bud buds honey* butterfl*",
        "bosque": "tree* leaf leaves forest* wood woods grass* field* bird* green* bough* meadow* oak* pine pines branch* corn harvest* bush* hill hills lamb* nightingale* prairie* farm*",
        "hielo": "snow* ice icy cold* winter* frost* frozen freez* white* pale* chill*",
        "piedra": "stone* rock* dust* grave* tomb* earth* mountain* wall walls desert* sand* marble* cliff* iron* clay* tower* ruin* sword*",
        "viento": "wind winds windy cloud* storm* air breeze* thunder* wing wings blow* gale* fly flew flying lightning* tempest* whirlwind*",
    },
    "fr": {
        "fuego": "feu feux flamme* brul* braise* cendre* ardent* ardeur* enfer* sang sanglant* incendi* embrase* rouge* foyer* fumee*",
        "agua": "mer mers eau eaux flot flots onde ondes vague vagues rive rives rivage* fleuve* lac lacs navire* voiles ecume* ocean* pluie* source* fontaine* ruisseau* marin* bateau* barque*",
        "noche": "nuit* ombre* sombre* lune* etoile* tenebre* noir* reve reves songe* minuit obscur* soir soirs deuil*",
        "luz": "lumiere* soleil* aurore* aube* or dore* clair* clarte* rayon* ciel cieux lueur* brill* splendeur* jour jours eclat* azur* ange anges",
        "flor": "fleur* rose roses lys lis jardin* parfum* printemps abeille* papillon* violette* lilas eclos* avril mai muguet* petale* bouquet*",
        "bosque": "bois foret* arbre* feuill* champ champs herbe* oiseau* rameau* branche* chene* vert verts verte* verdure* verdoy* rossignol* ble bles moisson* vigne* nid nids sapin* boeuf* berger*",
        "hielo": "neig* glace* glac* froid* hiver* givre* blanc* pale* frileu* frimas",
        "piedra": "pierre* roche roches rocher* tombe tombes tombeau* marbre* poussiere* terre* desert* sable* mur murs montagne* mont monts ruine* fer airain* epee* tour tours cimetiere*",
        "viento": "vent vents nuage* nue nues orage* air :brise brises tempete* aile ailes souffle* tonnerre* foudre* eclair eclairs vol bise*",
    },
    "pt": {
        "fuego": "fogo* chama chamas arde ardem ardend* ardent* ardia* ardor* brasa* cinza* infern* sangue* sangrent* incendi* queim* fogueira* fumo rubr* vulc*",
        "agua": "mar mares onda ondas agua aguas rio rios fonte fontes lago* praia* nau naus navi* naveg* espuma* oceano* chuva* vela velas marinh* regato* ribeir* maré*",
        "noche": "noite* sombra* sombri* escur* lua luar estrella* estrela* treva* negr* nocturn* noturn* sonho sonhos luto",
        "luz": "luz luzes sol soes aurora* alva dia oiro ouro dourad* raio raios ceo ceos ceu ceus claridad* clarao claroe* brilh* fulgor* fulg* resplend* celest* manha*",
        "flor": "flor flores rosa rosas jardi* lirio* perfum* primavera* petal* violeta* abelha* borbolet* aroma* maio abril cravo* jasmi*",
        "bosque": "bosque* arvore* selva* folha folhas ramo ramos campo campos relva* matta mata mattas matas floresta* prado* passarinh* passaro* ave aves palmeira* sertao* sabiá verde* valle* vale vales pinh* rouxinol*",
        "hielo": "neve* gelo gelos gelad* inverno* frio* fria* branc* pallid* palid*  nevad* geada*",
        "piedra": "pedra* rocha* tumba* tumulo* sepulcr* campa campas marmor* terra* deserto* areia* muro* ruina* serra* montanha* monte montes ferro*  espada* poeira* penha* penedo*",
        "viento": "vento* nuvem nuvens tempestad* procella* procela* brisa* ar ares trovao* trovo* aza azas asa asas voo* voa* sopro* furac* zephyr* zefir* relampag*",
    },
    "it": {
        "fuego": "foco fuoco fochi fuochi fiamm* arde ardea ardent* ardev* ardend* ardor* arso arsa arse arsi incend* cenero nera neri nere infern* sangu* bruci* brage bragia* bollor* bollent* fumm* fumo rogo rovent* vampa*",
        "agua": "mar mare mari onda onde acqua acque fiume fiumi fonte fonti lago* lido lidi nave navi naviglio vela vele spuma* oceano* pioggia* riva rive rivo ruscell* marin* flutt* barca*",
        "noche": "notte* notti ombra* ombre luna stelle* stella* buio oscur* scur* tenebr* ner* sogno sogni nottur* bruno bruna",
        "luz": "luce luci lume lumi sol sole soli alba aurora* giorno raggi* raggio ciel cielo cieli chiar* splend* fulg* oro dorat* lucent* sfavill* lampeggi* beat* angelo gelid* gelat*",
        "flor": "fior fiore fiori fioret* rosa rose giardin* gigl* primaver* viola viole profum* odor* maggio aprile ape api farfall* ghirland* petal*",
        "bosque": "bosc* selva selve albero alberi fronda* frond* fogli*  ramo prat* campo campi campagn* erb* verd* augell* uccell* usignol* lauro* lauri valle valli pino pini pastor* gregge greggi* messe messi",
        "hielo": "neve nevi ghiacci* gel* verno inverno fredd* bianc* pallid* brina* algent*",
        "piedra": "pietra pietre petr* sass* rocc* tomb* sepolcr* marm* polve* terra terre desert* aren* mur* rovin* ruina ruine monte monti montagn* ferr* spad* scoglio scogli*   balza* torre torri",
        "viento": "vento venti nub* nuvol* tempest* aria aer* aura aure tuon* ali ale volo vola* volar* soffi* fulmin* procell* bufera* turbin* zefir* baleno*",
    },
    "de": {
        "fuego": "feuer* flamm* brenn* brannt* glut* gluth* asche* holl* blut* rauch* funke* heiss* lohe* rot rote* roten roth rothe* gluh*",
        "agua": "meer* see seen welle* wasser* fluss* flut* fluth* strom* ufer* schiff* bach bache quell* regen* woge* insel* strand* schaum* brunnen* kahn*",
        "noche": "nacht* dunk* schatten* mond* stern* finster* schwarz* traum* mitternacht* dammer* abend*",
        "luz": "licht* sonn* morgen* gold* strahl* hell* himmel* glanz* tag tage schein* leucht* klar* engel* funkel*",
        "flor": "blum* blut'* blute* bluhe* bluth* rose rosen garten* lilie* fruhling* lenz* mai duft* veilchen* knospe* biene* schmetterling* kranz* maien*",
        "bosque": "wald* walde* baum* laub* blatt* feld* wiese* gras* vogel* vogl* grun* linde* eiche* tanne* zweig* flur* nachtigall* tal thal tale* hirt* korn* wipfel*",
        "hielo": "schnee* eis eisig* winter* kalt* kuhl* frost* weiss weisse weissen weisser weisses bleich* blass* frier*",
        "piedra": "stein* fels felsen* grab*  staub* erde* berg* wuste* sand* mauer* marmor* turm* thurm* eisen* schloss* burg* schwert* sarg*",
        "viento": "wind* wolke* sturm* luft* luft* flugel* donner* blitz*  hauch* flieg* flog* gewitter* braus* saus*",
    },
    "ru": {
        "fuego": "огонь огн? огнем огнями огней огненн* пламен* пламя* гор?щ* пожар* пепел* пепл* жар жара жаром кров? кровью кровав* костер* костр* пыла* дым* ад ада аду красн* жгуч* жеч* зажг*",
        "agua": "море* моря* морск* морск* волн* вод* река реки реке реку рекой речк* берег* корабл* парус* ручей* ручь* дожд* озер* пена пены океан* струй* струи струя влаг* челн*",
        "noche": "ноч* тень* тени* теней тьм* темн* мрак* мрач* луна луны луне луной лунн* звезд* черн* сон сны сном сна снов полноч* вечер* сумрак*",
        "luz": "свет* солнц* заря зари зарей зорь утр? утром утренн* луч лучи лучей луча лучами лучом золот* неб* сия* блеск* блест* ясн* день дня дней рассвет* лазур* ангел*",
        "flor": "цвет* роз розы роза розу розой сад сада саду сады садов весн* май мая ландыш* сирен* аромат* лепест* лили* пчел* фиалк* венок* мотыл*",
        "bosque": "лес* дерев* лист* листья поле поля полях полей трав* птиц* птичк* зелен* берез* дуб* соловей* соловь* роща* рощ* ветв* степ* сосн* нив* липа липы лип луг* ель ели кон? коней коням*",
        "hielo": "снег* снеж* лед* льд* зим* холод* мороз* бел?? бел?? белеет бледн* метел* вьюг* иней*",
        "piedra": "камен* камн* скал* могил* гроб* прах* земл* земн* пустын* песок* песк* гор гора горы горах гранит* мрамор* стен* пыль* желез* утес* меч мечи булат*",
        "viento": "ветер* ветр* туч* облак* бур? бурь бурей бурям* гром грома громов громы воздух* крыл* молни* гроз* вихр* лет?т* полет* дыхан* веян* эфир*",
    },
    # arabe y persa: sin vocales breves; el arabe lleva pegados la conjuncion, la preposicion y el articulo (los quita `patron`)
    "ar": {
        "fuego": "نار نيران نارا لهب* لهيب* جمر* احتر* حرق* حريق* حرار* رماد* دم دما دماء* دمي دمه جحيم* سعير* لظى شعل* اشتع* موقد* توقد* دخان* صلي*",
        "agua": "بحر* بحور بحار موج* امواج* ماء ماءا مياه* مائه* نهر* انهار سفين* سفن مطر* امطار غيث* دمع* دموع* سيل* سيول شاطي* ندى الندى غدير* بيرا بير لج* يم زورق* نيل النيل دجل* فرات*",
        "noche": "ليل* ليال* ظلام* ظلم الظلم ظلمة* دجى دجي* دجا قمر* بدر* نجم* نجوم* كوكب* كواكب* ظل ظلال* سواد* اسود* سود حلم* احلام* نوم* سهر* سهد* غسق* سحر الثريا هلال*",
        "luz": "نور* انوار* شمس* شموس ضوء* ضياء* صبح* صباح* فجر* نهار* برق* ذهب* سماء* سنا* اشرق* مشرق* لاح* ضحى مصباح* سراج* منير*",
        "flor": "زهر* ازهار* ورد* ورود وردة* روض* رياض* حديق* حدايق عطر* مسك* عبير* ربيع* ياسمين نرجس* بستان* نسرين* اقحوان* ريحان* نحل* فراش* طيب* شذا*",
        "bosque": "شجر* اشجار* غصن* غصون* اغصان* ورق* اوراق* نخل* نخيل* غاب* عشب* طير* طيور* حمام* بلبل* عصفور* عندليب* مرع* حقل* حقول* زرع* واد الوادي وادي* غزال* ظبي* ظباء* البان ايك*",
        "hielo": "ثلج* ثلوج* برد البرد بارد* جليد* شتاء* بيض* ابيض* بياض* صقيع* شيب* مشيب*",
        "piedra": "حجر* احجار* حجارة* صخر* صخور* جبل* جبال* تراب* ترب الترب قبر* قبور* رمل* رمال* صحراء* بيد البيداء* الفلا* ارض* اطلال* طلل* ديار* دمن* سيف* سيوف* رمح* رماح* حديد* جدار* قصر* قصور* رسم* لحد*",
        "viento": "ريح* رياح* نسيم* صبا الصبا هواء* سحاب* سحب* غيم* غمام* عاصف* عواصف* رعد* جناح* اجنح* طار يطير* هبوب* هبت غبار*",
    },
    "fa": {
        "fuego": "اتش* شعل* سوز* سوخت* خون* خاکستر* دوزخ* اخگر* شرر* شرار* دود* گرم* کباب* برافروخ* تنور*",
        "agua": "دریا* اب ابی ابم موج* رودخانه* جوی* چشمه* باران* کشتی* ساحل* اشک* سیل* قطره* بحر* لب‌جوی حباب* ژاله* گرداب*",
        "noche": "شب* ماه ماهتاب* ستاره* اختر* تاریک* سیاه* سیه* سایه* ظلمت* خواب* پروین* تیره* مهتاب*",
        "luz": "نور* روشن* خورشید* افتاب* صبح* سحر* روز روزها زر زرین* چراغ* شمع* اسمان* فلک* گردون* بامداد* طلوع* پرتو* فروغ* برق*",
        "flor": "گل* لاله* سنبل* نرگس* بنفشه* سوسن* بهار* باغ* گلستان* بوستان* غنچه* مشک مشکین* مشکبو* عنبر* عطر* پروانه* نسرین* سمن* یاسمن* ریحان* زنبور*",
        "bosque": "درخت* برگ* شاخ* سرو* چمن* سبز* مرغ* بلبل* کبوتر* جنگل* گیاه* دشت* کشت کشتزار* خرمن* اهو* بید صنوبر* قمری* هدهد*",
        "hielo": "برف* یخ* سرد* زمستان* سپید* سفید* خزان* دی افسرد*",
        "piedra": "سنگ* کوه* خاک* گور* بیابان* صحرا* شمشیر* تیغ* اهن* دیوار* ویران* خراب* زمین* لعل* گوهر* خنجر* کاخ* قلعه* مزار*",
        "viento": "باد بادی بادها نسیم* صبا* ابر ابری ابرها ابرهای طوفان* توفان* رعد* پرواز* پری* بال هوا* غبار*",
    },
    "tr": {
        "fuego": "ates* od odu odun oda alev* yan yanar* yandi* yandim* yakar* yakti* yanmis* kan kani* kanli* kul kulu kizil* duman* tutus* suzan* cehennem*",
        "agua": "deniz* derya* sular* suda sudan suyu* dalga* irmak* nehir* cay cayi* pinar* cesme* gemi* yagmur* gozyas* yas yasi* yaslar* sel seller* gol golu* katre* sahil* kiyi*",
        "noche": "gece geceler* gecesi* geceye geceyi gecem* karanlik* karanlig* ay ayin aylar yildiz* golge* kara karalar* siyah* ruya* uyku* zulmet* aksam* leyl* seb sebi*",
        "luz": "isik* isig* nur nuru* gunes* gun gunu* sabah* seher* safak* parla* altin* gok goku* gokler* sema* ziya* aydin* mihr simsek*",
        "flor": "gul gulu* guller* gulum cicek* bahce* bag baglar* lale* sumbul* bahar* koku* nergis* menekse* karanfil* gonca* reyhan* yasemin* ari arilar kelebek* misk* gulsen* gulistan*",
        "bosque": "agac* yaprak* dal dali* dallar* orman* cimen* cayir* yesil* kus kuslar* kusu* bulbul* turna* servi* selvi* ova* yayla* ceylan* ahu* cemen* keklik* guvercin* sahin* koyun* dere dereler*",
        "hielo": "kar kari* karli* karlar* buz* soguk* kis kisin kislar* ak beyaz* solgun* ayaz* hazan* guz guzun",
        "piedra": "tas tasi* taslar* dag dagi* daglar* daglara toprak* kaya* mezar* col cole* coller* kilic* demir* duvar* kale* turab* yer yere yerler* kabir* sahra* hancer*",
        "viento": "yel yeli* yeller* ruzgar* bulut* firtina* saba* bad badi* kanat* uc ucar* uctu* ucan* esen eser* esti* hava* nesim* boran*",
    },
    "az": {
        "fuego": "od odu oduna odun odlu* atəş* alov* yan yanar* yandı* yandım* yanıb* yaxar* yaxdı* qan qanı* qanlı* köz* kül külə* şölə* tüstü* cəhənnəm*",
        "agua": "dəniz* dərya* suyu* sular* suda sudan dalğa* çay çayı* bulaq* gəmi* yağış* yağmur* göz-yaş* yaş yaşı yaşın yaşım yaşlar* sel seller* göl gölü* kür araz* ümman* çeşmə*",
        "noche": "gecə* qaranlıq* qaranlığ* ayın aya aydan məhtab* qəmər* ulduz* kölgə* qara qaralar* siyah* yuxu* zülmət* axşam* şəb şəbi şəblər*",
        "luz": "işıq* işığ* nur nuru* günəş* gün günü* səhər* sübh* şəfəq* parla* qızıl* göy göylər* göyə səma* ziya* aydın* mehr* çıraq* şəm şəmi* xurşid*",
        "flor": "gül gülü* güllər* gülüm çiçək* bağ bağı bağın bağda bağlar* bağça* lalə* sünbül* bahar* yaz qoxu* ətir* ətri* nərgiz* bənövşə* qərənfil* qönçə* reyhan* arı arılar kəpənək* müşk müşki müşkü gülşən* gülüstan*",
        "bosque": "ağac* yarpaq* budaq* meşə* çəmən* çayır* yaşıl* quş quşlar* quşu* bülbül* durna* sərv* çöl* yaylaq* ceyran* ahu* kəklik* göyərçin* tərlan* laçın* qoyun* dərə*",
        "hielo": "qar qarın qardan qarlı* qarlar* buz* soyuq* qış qışı* qışlar* ağ ağappaq* bəyaz* şaxta* solğun* payız* xəzan*",
        "piedra": "daş daşı* daşlar* dağ dağı* dağlar* torpaq* torpağ* qaya* məzar* səhra* qılınc* dəmir dəmirdən divar* qala qalası qalalar* yer yerə yerlər* qəbir* qəbr* xəncər* xak*",
        "viento": "yel yeli* yellər* külək* bulud* fırtına* səba bad badi* qanad* uçar* uçdu* uçan* əsən əsər* əsdi* hava* nəsim boran* tufan* ildırım*",
    },
    "hy": {
        "fuego": "հուր* հրաբ* հրեղեն* կրակ* բոց* այրում* այրվ* այրէ* այրած* վառ* արյուն* արիւն* մոխիր* մոխր* ծուխ* ծխ* խարույկ* դժոխ* կայծ* հրդեհ*",
        "agua": "ծով* ջուր* ջր* գետ գետի* գետը գետեր* ալիք* ալեք* աղբյուր* աղբիւր* առու* լիճ* լճ* նավ նաւ նավի* նաւի* նավակ* անձրև* անձրեւ* արցունք* արտասու* ցող* կաթիլ* ափ ափին ափեր*",
        "noche": "գիշեր* լուսին* լուսն* աստղ* խավար* խաւար* ստվեր* ստուեր* մութ* մութն* մթ* սև սեւ սևա* սեւա* երազ* քուն քնած* երեկո* իրիկ*",
        "luz": "լույս* լոյս* լուսա* լուսե* արև* արեւ* արեգ* առավոտ* առաւօտ* արշալույս* արշալոյս* ոսկ* երկինք* երկն* շող* ճառագայթ* պայծառ* փայլ* ցերեկ* կայծակ*",
        "flor": "ծաղիկ* ծաղկ* վարդ վարդի վարդեր* վարդը վարդն վարդին վարդեն* շուշան* մանուշակ* գարուն* գարն* պարտեզ* պարտէզ* բույր* բոյր* բուրմ* մեղու* թիթեռ* թիթեր* յասման* նարգիզ* հոտ կոկոն*",
        "bosque": "ծառ* անտառ* տերև* տերեւ* ճյուղ* ճիւղ* խոտ* դաշտ* կանաչ* թռչուն* թռչն* հավք* հաւք* սոխակ* բլբուլ* կռունկ* արտ արտի արտեր* հովիտ* հովտ* եղնիկ* ուռ ուռի* այգի* այգու*",
        "hielo": "ձյուն* ձիւն* ձյան* սառ* ցուրտ* ցրտ* ձմեռ* ձմռ* սպիտակ* ճերմակ* աշուն* աշն* գունատ*",
        "piedra": "քար* ժայռ* սար սարի* սարեր* սարից լեռ* լեռն* հող հողը հողի հողին հողեր* գերեզման* գերեզ* շիրիմ* ավազ* աւազ* անապատ* սուր սուրը երկաթ* պատ պատեր* ավերակ* աւերակ* բերդ* փոշի* մարմար* տապան*",
        "viento": "քամի* քամու* հով հովի* հովեր* զեփյուռ* զեփիւռ* ամպ* փոթորիկ* փոթորկ* մրրիկ* որոտ* թև թեւ թևեր* թեւեր* թռ* սյուք* սիւք* հողմ*",
    },
    "ka": {
        "fuego": "ცეცხლ* ალი ალის ალად ალმ* დამწვ* იწვ* მწველ* ვიწვ* სისხლ* ნაცარ* ნაცრ* ფერფლ* კვამლ* ნაპერწკ* ჯოჯოხეთ* აგიზგიზ* კერა* კერის",
        "agua": "ზღვა* ზღვის* წყალ* წყლის* წყლით* წყლად* წყლები* მდინარ* ტალღ* ნაკად* წყარო* ნავი* ნავს წვიმ* ცრემლ* ტბა* ტბის* ნაპირ* ღელე* რუ მტკვარ* მტკვრ* არაგვ* თერგ* ნამი* ცვარ*",
        "noche": "ღამ* მთვარ* ვარსკვლავ* ბნელ* სიბნელ* წყვდიად* ჩრდილ* შავ* სიზმარ* სიზმრ* ძილ* საღამო* ბინდ* მწუხრ*",
        "luz": "სინათლ* ნათელ* ნათლ* მზე* მზის* მზეს დილა* დილის* ცისკარ* განთიად* ოქრო* ცა ცის ცას ცაზე ცად* ბრწყინ* სხივ* შუქ* ელვარ* ელვა* დღე დღის კაშკაშ*",
        "flor": "ყვავილ* ვარდ* ია იას იები* იის გაზაფხულ* ბაღ* წალკოტ* სურნელ* ნარგიზ* შროშან* ზამბახ* ფუტკარ* პეპელ* კოკორ* სუნნელ*",
        "bosque": "ხე ხის ხეს ხეები* ხეთ* ტყე* ტყის* ფოთ* ტოტ* ბალახ* მინდორ* მინდვრ* მწვან* ფრინველ* ჩიტ* ბულბულ* იადონ* მტრედ* ჭადარ* ველი ველს ველად* ყანა* ყანის* ირემ* ირმ* ვაზ* ვენახ* არწივ* მერცხალ*",
        "hielo": "თოვლ* ყინ* ცივ* სიცივ* ზამთარ* ზამთრ* თეთრ* სუსხ* შემოდგომ* ფერმკრთალ* ყინვ*",
        "piedra": "ქვა* ქვის* კლდ* მთა მთის მთას მთები* მთებ* მთათ* მიწა* მიწის* საფლავ* მტვერ* მტვრ* უდაბნო* ხმალ* ხმლ* რკინ* კედელ* კედლ* ციხე* ციხის* ნანგრევ* ლოდ* სამარ* მარმარილო*",
        "viento": "ქარ ქარი* ქარს ქარის* ნიავ* ღრუბელ* ღრუბლ* ქარიშხალ* ქარიშხლ* გრიგალ* ჭექ* ფრთ* ფრენ* მიფრ* აფრინ* ჰაერ* სიო სიოს ქროლ* ქრის",
    },
    # en hawaiano «ua» es lluvia y tambien marca de tiempo, y «la» es sol y particula: no se cuentan
    "haw": {
        "fuego": "ahi wela ʻenaʻena koko lama ihoiho mehana hoʻopumehana pumehana", "agua": "kai wai moana nalu kahawai hunakai māpuna māpunapuna",
        "noche": "pō mahina hōkū ahiahi aumoe ʻaumoe", "luz": "lani lā ao awakea ānuenue aniani", "flor": "pua lei loke rose lehua ʻala aala ʻaʻala onaona liko maile lilia ilima",
        "bosque": "nahele manu lau niu palai uka kiawe wao waokele waokela ʻiʻiwi hala", "hielo": "anu anuanu hau huʻihuʻi kēhau līhau", "piedra": "pali mauna one pōhaku kuahiwi ʻāina aina moku",
        "viento": "makani ahe aheahe kolonahe moani noe ʻohu ohu puʻulena kōaniani kiu",
    },
    "mi": {
        "fuego": "ahi toto", "agua": "wai moana roimata tai ākau awa ua waka", "noche": "pō marama whetū", "luz": "rangi rā ao", "flor": "puāwai putiputi", "bosque": "manu ngahere rākau",
        "hielo": "huka anu", "piedra": "whenua maunga toka one", "viento": "hau matangi kapua",
    },
    "la": {
        "fuego": "ignis ignes ignem flamma* sanguis cruent*", "agua": "mare maris pontus pelagus unda* aqua* amnis amnes flumen nave ratis litora* hiemes", "noche": "nox noctis umbra* luna* tenebr*",
        "luz": "lux lucis sol solis dies caelum caelumque aurum", "flor": "flos flores rosa* lauro laurus carmen", "bosque": "silva* nemus arbor ornos ulm* avis cerv*", "hielo": "nix nives algidos frigus", "piedra": "mons montes saxum terra terras humum", "viento": "vent* noto flatibus vela",
    },
    "grc": {
        "fuego": "πυρ πυρος φλοξ αιματος", "agua": "ποντος ποντου ποντοιο ποντω αλος υδωρ ρεεθρα θαλασσ* προχοησιν δακρυ δακρυσι", "noche": "νυξ νυκτος σποδιη αιδης", "luz": "ηλιος ηλιον αστρων χρυσειον χρυσ*",
        "flor": "ροδ* ανθ* κισσωδει βοτρυς", "bosque": "φυτον δρακων λεων πορδαλις αηδονες ιπποι ιππους", "hielo": "χειμεριοιο χιων", "piedra": "πετρας γαιαν γαιης γης", "viento": "ανεμο* αυρ* θυελληεντι",
    },
    "af": {
        "fuego": "vuur* vlam* brand* bloed* rook gloed* hitte* warm*", "agua": "see seë water* golf golwe* rivier* reën* stroom* skip* boot* vloed* spruit* strand* traan trane*",
        "noche": "nag nagte* aand* donker* skaduwee* maan ster sterre* sterretjie* droom* drome* swart* slaap*", "luz": "lig ligte* son sonne* sonskyn* dag dae môre* goud* goue hemel* skyn* glans* blink* helder* straal* strale*",
        "flor": "blom* roos rose* lente* tuin* heuning* geur* knop*", "bosque": "boom bome* bos bosse* blaar* blare* gras* voël* veld* tak takke* groen* hout*",
        "hielo": "sneeu* ys koud* koue winter* ryp wit* bleek*", "piedra": "klip* rots* berg* stof* graf* aarde* grond* sand* muur* yster* vlakte*", "viento": "wind* wolk* storm* lug* donder* vlieg* vleuel* vlerk* weerlig* waai*",
    },
    "sw": {
        "fuego": "moto moshi damu", "agua": "maji bahari mto mito mvua mawimbi wimbi chombo pwani", "noche": "usiku giza kiza mwezi nyota", "luz": "jua nuru mwanga mbingu* dhahabu taa mchana",
        "flor": "maua waridi asali uwaridi", "bosque": "mti miti ndege msitu mwitu majani simba", "hielo": "baridi nyeupe", "piedra": "ardhi mlima milima jiwe mawe kaburi udongo upanga nti nchi nyumba majumba", "viento": "upepo pepo mawingu wingu ngurumo",
    },
    "xh": {
        "fuego": "umlilo igazi", "agua": "amanzi ulwandle umlambo imvula", "noche": "ubusuku inyanga inkwenkwezi ubumnyama", "luz": "ilanga izulu ukukhanya", "flor": "intyatyambo*", "bosque": "umthi ihlathi intaka* amasimi",
        "hielo": "ingqele ikhephu", "piedra": "umhlaba ilizwe* ilitye intaba* lizwe* izwe*", "viento": "umoya* moya* ilifu",
    },
    "nah": {
        "fuego": "tletl popoca* poctli", "agua": "atl atoyatl ahuach*", "noche": "yohual* metztli citlal*", "luz": "tonameyo* tona* ilhuicac* teocuitla*", "flor": "xochi*", "bosque": "tzinitzca* quechol* zacuan* miahuatototl* tototl*",
        "hielo": "cetl", "piedra": "chalchiuh* tepetl", "viento": "ehecatl",
    },
    # el chino se cuenta por caracter
    "zh": {
        "fuego": "火燒焰灰血燭煙炎烽赤熱焚", "agua": "江河海水流波浪舟船湖雨溪潮帆泉池渡浦浮", "noche": "夜月星暗影夢黑暝宵昏暮夕醉燈",
        "luz": "日光明金天曉晴朝照陽輝霞耀", "flor": "花桃梅蘭菊芳香春紅李蓮蝶蕊荷杏", "bosque": "林木樹草葉竹松柳鳥山野桑田鶯綠翠蘆鶴猿",
        "hielo": "雪冰寒冷霜白凍玉涼冬露", "piedra": "石土塵墓城沙關塞地岩壁劍鐵戈陵磧漠", "viento": "風雲飛氣吹鴻雁飄雷羽翼蓬",
    },
}


# Palabras que empiezan igual pero son otra cosa: «vert» sí, «vertu» no.
FUERA = {
    "es": "arboló llamas lagos",
    "en": "sung sunk sunday lightly brooking waterford bought palestine palette bushman greenwich gravely graver gravers gravel violently violence shaded whitefield",
    "fr": "vertu vertus vertueux vertigineux embrasser embrassant embrassement palefrois palette rougeaude terreur terreurs pierrette enferme enferre dorer clairon clairons eclater",
    "pt": "chamá lagosta tumulto florete selvagem selvagens queimá alvares",
    "it": "bruciato nerbo nervi pinge pinse selvaggio pietro",
    "de": "weisst graben buche helllaut roten",
    "ar": "فؤاد فؤادي فؤاده فؤادا فؤادك الفؤاد ربيعة شيبان وقد فلا بأن وأرضى",
    "tr": "yandik ayrilik ayrilig sulh kanun kulun kuluyum gunah gullac",
    "ru": "конечно кончен кончил лисица кровли кровле кровлям деревни деревня деревне бельведера ветрила ветрило громады лучше лучших розно садит",
}


# En las obras muy largas ningun tema se sale mucho de lo comun. En la Comedia los primeros casi empatan: manda lo que cuenta cada cantica: el infierno arde,
# el purgatorio es una montana que sale del mar y el paraiso es de luz. «Leaves of Grass» lleva el suyo en el titulo.
# «Memorias del circo» casi no nombra paisaje (una palabra por tema): lleva la luz de la carpa.
OBRAS = {"it-dante-alighier-inferno": (0, 7), "it-dante-alighier-purgatorio": (7, 1), "it-dante-alighier-paradiso": (3, 0), "en-walt-whitman-leaves-of-grass": (5, 0), "es-ramon-lopez-ve-memorias-del-circo": (3, 4)}


def plano(t: str) -> str:
    t = unicodedata.normalize("NFKD", t.lower().replace("ß", "ss").replace("й", "\ue000").replace("ё", "е"))
    return "".join(c for c in t if not unicodedata.combining(c)).replace("\ue000", "й")


@functools.cache
def fuera(idioma: str) -> frozenset:
    return frozenset(plano(w) for w in FUERA.get(idioma, "").split())


def patron(raices: str, idioma: str = "") -> re.Pattern:
    partes = []
    for r in raices.split():
        r = plano(r)
        partes.append(r[:-1].replace("?", r"\w") + r"\w*" if r.endswith("*") else r.replace("?", r"\w"))
    pegado = r"[وف]?[بكل]?(?:ال|ل)?" if idioma == "ar" else ""
    return re.compile(pegado + r"(?:" + "|".join(partes) + r")\Z")


VOCALES = re.compile(r"[\u0640\u064b-\u0652\u0670]")  # vocales breves y alargadores: no son letra y partirian la palabra


def contar(texto: str, idioma: str, patrones, memoria) -> tuple[int, list[collections.Counter]]:
    """Cuantas palabras tiene el poema y, por tema, cuales le tocan (tal como estan escritas)."""
    cuenta = [collections.Counter() for _ in TEMAS]
    if idioma == "zh":
        signos = re.findall(r"[\u4e00-\u9fff]", texto)
        for s in signos:
            for k, t in enumerate(TEMAS):
                if s in LISTAS["zh"][t]:
                    cuenta[k][s] += 1
                    break
        return len(signos), cuenta
    if idioma in ("ar", "fa"):
        texto = VOCALES.sub("", texto)
    palabras = re.findall(r"[^\W\d_]+(?:\u0301[^\W\d_]*)*", texto.lower())
    for w in palabras:
        k = memoria.get(w)
        if k is None:
            p = plano(w)
            k = memoria[w] = -1 if p in fuera(idioma) else next((i for i, pat in enumerate(patrones) if pat.match(p)), -1)
        if k >= 0:
            cuenta[k][w.replace("\u0301", "")] += 1
    return len(palabras), cuenta


def en_espanol() -> dict:
    """{id: traduccion entera al espanol}. Las lenguas sin lista propia se cuentan ahi: es el mismo poema y las palabras ya estan probadas."""
    sale: dict = {}
    for f in (RAIZ / "datos" / "idiomas" / "fuente").glob("*.txt"):
        for b in f.read_text(encoding="utf-8").split("## ")[1:]:
            c, _, x = b.partition("\n")
            sale[c.split(" | ")[0]] = "\n".join(l.split("¦")[0].strip() for l in x.split("\n"))
    return sale


def main() -> None:
    pub = RAIZ / "public" / "datos"
    galaxia = json.loads((pub / "galaxia.json").read_text(encoding="utf-8"))
    archivos = {a["id"]: json.loads((pub / "textos" / f"{a['id']}.json").read_text(encoding="utf-8")) for a in galaxia["autores"]}
    texto = {t["id"]: t for lista in archivos.values() for t in lista}
    poemas = galaxia["poemas"]
    ajeno = {p["id"] for p in poemas if p["l"] not in LISTAS}
    traducido = en_espanol()
    lengua = {p["id"]: "es" if p["id"] in ajeno else p["l"] for p in poemas}
    usadas = [l for l in LISTAS if any(p["l"] == l for p in poemas)]
    patrones = {l: [patron(LISTAS[l][t], l) for t in TEMAS] for l in usadas if l != "zh"}
    memoria: dict = {l: {} for l in usadas}
    datos = {p["id"]: contar(traducido[p["id"]] if p["id"] in ajeno else texto[p["id"]]["texto"], lengua[p["id"]], patrones.get(lengua[p["id"]]), memoria[lengua[p["id"]]]) for p in poemas}
    # lo normal en cada idioma: promedio por poema, para que una obra de diez mil versos no mande
    normal = {}
    for l in usadas:
        suyos = [datos[p["id"]] for p in poemas if p["l"] == l]
        normal[l] = [sum(sum(c[k].values()) / max(n, 1) for n, c in suyos) / len(suyos) for k in range(len(TEMAS))]
    temas: dict = {}
    for p in poemas:
        n, c = datos[p["id"]]
        mu, peso = normal[lengua[p["id"]]], 25 if p["l"] == "zh" else 55  # un poema corto necesita mas de una palabra para salirse mucho
        nota = [(sum(c[k].values()) + peso * mu[k]) / (n + peso) / mu[k] if c[k] else 0 for k in range(len(TEMAS))]
        orden = sorted(range(len(TEMAS)), key=lambda k: -nota[k])
        if nota[orden[0]] > 0:
            a, b = OBRAS.get(p["id"], (orden[0], orden[1] if nota[orden[1]] > 0 else orden[0]))
            palabras = [w for w, _ in c[a].most_common(3)] + ([w for w, _ in c[b].most_common(2)] if b != a else [])
            temas[p["id"]] = (a, b, [] if p["id"] in ajeno else palabras)
    huerfanos = [p for p in poemas if p["id"] not in temas]
    for p in huerfanos:
        v = next((v for v in p["v"] if v in temas), None)
        temas[p["id"]] = (*temas[v][:2], []) if v else (8, 2, [])
    for p in poemas:
        a, b, palabras = temas[p["id"]]
        p["c"] = f"{a}{b}"
        texto[p["id"]].pop("c", None)
        if palabras:
            texto[p["id"]]["c"] = palabras
    (pub / "galaxia.json").write_text(json.dumps(galaxia, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for a, lista in archivos.items():
        (pub / "textos" / f"{a}.json").write_text(json.dumps(lista, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    reparto = collections.Counter(TEMAS[int(p["c"][0])] for p in poemas)
    print("mundos:", ", ".join(f"{t} {n}" for t, n in reparto.most_common()), "| sin palabras propias:", len(huerfanos))
    if "-v" in sys.argv:
        for p in poemas:
            if p.get("p"):
                a, b, w = temas[p["id"]]
                n, c = datos[p["id"]]
                print(f"  {p['t']}: {TEMAS[a]}/{TEMAS[b]} {w}", [round(sum(c[k].values()) / n / normal[lengua[p['id']]][k], 2) for k in range(9)])
        for l in usadas:
            print(l, [round(1000 * x, 1) for x in normal[l]], collections.Counter(TEMAS[int(p["c"][0])] for p in poemas if p["l"] == l).most_common())
            for k in range(9):
                t = collections.Counter()
                for p in poemas:
                    if p["l"] == l:
                        t.update(set(datos[p["id"]][1][k]))
                print("   ", TEMAS[k], " ".join(f"{w}:{x}" for w, x in t.most_common(46)))


if __name__ == "__main__":
    main()
