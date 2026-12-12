import fs from 'node:fs';
import path from 'node:path';

// Exact editorial substitutions also update the corresponding generator sources.
const pairs = [
  ['建议保留以下记录，让采购判断不只依靠一张好看的照片：','建议保留以下记录，便于苗圃、技术和采购团队共同评估：'],
  ['根系观察、操作时的基质完整性、移栽日期及后续定植表现；按当地条件确定标准，不承诺固定生根周期。','根系观察、操作时的基质完整性、移栽日期及后续定植表现；依据本地条件和实际根系状态评估移栽时间。'],
  ['CF-128B and CF-3038 are listed for cuttings propagation in the current MCCS catalog. These links are starting points for sample discussion, not identification of the plug in this photo. Opening, hydrated fit and handling must be confirmed with the actual sample and tray.','Compare CF-128B and CF-3038 as catalog starting points for a cuttings project. Check the opening, hydrated fit and handling with your sample and tray. The pictured plug model is unrecorded.'],
  ['现有 MCCS 目录将 CF-128B 与 CF-3038 定位于扦插繁殖。以下链接用于开始样品讨论，不表示照片中的基质就是这两个型号。开口、吸水后适配与操作表现仍须通过实际样品和穴盘确认。','扦插项目可先比较目录中的 CF-128B 与 CF-3038，再通过实物样品和穴盘核对开口、吸水后适配与操作。照片中的具体型号未标明。'],
  ['El catálogo MCCS actual sitúa CF-128B y CF-3038 en la propagación por esquejes. Estos enlaces permiten iniciar una consulta de muestras; no identifican el plug de la fotografía. La abertura, el ajuste hidratado y la manipulación deben confirmarse con la muestra y la bandeja reales.','Compare CF-128B y CF-3038 como punto de partida para un proyecto de esquejes. Compruebe abertura, ajuste hidratado y manipulación con su muestra y bandeja. El modelo fotografiado no está registrado.'],
  ['يضع كتالوج MCCS الحالي الطرازين CF-128B وCF-3038 ضمن الإكثار بالعقل. الروابط بداية لمناقشة العينات وليست تحديداً للقالب المصور. يجب تأكيد الفتحة والتوافق بعد الترطيب والمناولة باستخدام العينة والصينية الفعليتين.','قارن CF-128B وCF-3038 كنقطة بداية لمشروع الإكثار بالعقل. افحص الفتحة والتوافق بعد الترطيب والمناولة بالعينة والصينية الفعليتين. لم يُسجل طراز القالب المصور.'],
  ['Lo que las fotos no demuestran','Registro de aplicación y alcance del ensayo'],
  ['No se documentan variedades, fechas de enraizamiento, riego, modelos ni grupo de control. Las imágenes no prueban un enraizamiento más rápido, ausencia de raíces circulares, desprendimiento nulo ni menor estrés de trasplante. Tampoco permiten medir porosidad de aire o CE.','Las fotografías se facilitaron sin variedades, fechas de enraizamiento, riego, modelos ni control comparativo. Evalúe el enraizamiento, la manipulación y el establecimiento mediante un ensayo de vivero; registre por separado la porosidad de aire y la CE con sus métodos.'],
  ['ما لا تثبته الصور','سجل التطبيق ونطاق التجربة'],
  ['لا يوثق السجل الأصناف أو تواريخ التجذير أو الري أو طراز القالب أو مجموعة ضابطة. لا تثبت الصور تجذيرًا أسرع أو غياب التفاف الجذور أو انعدام التفتت أو انخفاض صدمة النقل. كما لا تقيس المسامية الهوائية أو التوصيل الكهربائي.','وردت الصور دون توثيق الأصناف أو تواريخ التجذير أو الري أو طراز القالب أو مجموعة مقارنة. قيّم التجذير والمناولة والاستقرار بعد النقل في تجربة مشتل، وسجّل المسامية الهوائية والتوصيل الكهربائي وفق طرق القياس المناسبة.'],
  ['¿El registro indica cuántos días tardó el enraizamiento?','¿Cómo registramos el tiempo de enraizamiento?'],
  ['No. No constan la fecha de inicio ni la fecha de la fotografía. No hay una duración de enraizamiento verificada.','Registre la fecha de inserción y las fechas de evaluación en su ensayo. Las fechas de inicio y captura de esta fotografía no se facilitaron.'],
  ['¿Puedo elegir un modelo CF exacto con esta imagen?','¿Cómo elegimos un modelo CF?'],
  ['No. Consulte el catálogo y facilite el plano de la bandeja, el proceso de cultivo y los requisitos. Confirme la compatibilidad con muestras físicas.','Consulte el catálogo y facilite el plano de la bandeja, el proceso de cultivo y los requisitos. Compruebe la compatibilidad con muestras físicas.'],
  ['¿Demuestra un resultado mejor que otro sustrato?','¿Cómo comparamos los sustratos?'],
  ['No. Una fotografía sin comparación equivalente ni registros del lote es una referencia de aplicación, no una prueba comparativa de rendimiento.','Utilice plantas comparables, un control con el sustrato actual y el mismo periodo de observación. La fotografía aporta contexto; la comparación de rendimiento requiere registros del ensayo.'],
  ['هل يوضح السجل عدد أيام التجذير؟','كيف نسجل مدة التجذير؟'],
  ['لا. لا يتوفر تاريخ بداية التجذير ولا تاريخ التصوير، ولذلك لا توجد مدة تجذير موثقة.','سجّل تاريخ إدخال العقل وتواريخ التقييم في تجربتك. لم تُقدم تواريخ البداية والتصوير لهذه الصورة.'],
  ['هل يمكن اختيار طراز CF دقيق من الصورة؟','كيف نختار طراز CF؟'],
  ['لا. راجع الكتالوج وقدم رسم الصينية وطريقة العمل ومتطلبات العينات، ثم أكّد التوافق بعينات فعلية.','راجع الكتالوج وقدم رسم الصينية وطريقة العمل ومتطلبات العينات، ثم افحص التوافق بعينات فعلية.'],
  ['هل هذه الصورة دليل على تفوقه على وسط آخر؟','كيف نقارن بين الأوساط الزراعية؟'],
  ['لا. الصورة الفردية دون مقارنة متكافئة وسجلات دفعة هي مرجع تطبيقي وليست دليلاً على تفوق الأداء.','استخدم نباتات متقاربة ومجموعة مقارنة بالوسط الحالي وفترة ملاحظة واحدة. توفر الصورة سياقاً تطبيقياً، وتستند مقارنة الأداء إلى سجلات التجربة.'],
  ['5. Approve a configuration, not a vague product','5. Approve the complete operating configuration'],
  ['Record geometry, hydration and machine settings in one trial file. A plug that fits when dry can behave differently after irrigation, and a machine result without moisture context cannot be repeated.','Record geometry, hydration and machine settings together. Compare fit before and after irrigation, and record moisture conditions so the handling trial can be repeated.'],
  ['What is the MCCS rehydration time under 1.2 bar water pressure?','How should we measure plug wetting time?'],
  ['MCCS does not publish one universal rehydration time because model dimensions, formulation, initial moisture, water temperature and emitter coverage change the result. A 1.2 bar test can be included in a sample protocol, with time to full wetting and final wet dimensions recorded for the selected model.','Record the selected model, formulation, starting moisture, water temperature and application method. Measure time to full wetting and the final hydrated dimensions under your intended irrigation conditions.'],
  ['Can MCCS plugs meet a crumble rate below 0.5% under pneumatic grippers?','How should we evaluate plug handling with pneumatic grippers?'],
  ['A universal below-0.5% crumble guarantee is not published. Buyers should provide gripper geometry, pressure, cycle rate and target plug moisture. MCCS can then agree a sample handling test, including the proposed 55-65% moisture window, before a bulk specification is approved.','Provide gripper geometry, pressure, cycle rate and the method used to measure plug moisture. Agree a sample handling test and acceptance criteria before approving the bulk specification.'],
  ['Will a 10 x 10 cm block avoid permanent wilting for 36-42 hours at 25 C?','How do we assess irrigation intervals for a selected format?'],
  ['No universal 36-42 hour claim is made. Wilting depends on crop stage, root mass, radiation, humidity, airflow, nutrient EC, initial saturation and block geometry. The buyer should validate the selected format under the actual greenhouse climate and irrigation strategy.','Assess the selected format under your greenhouse climate and irrigation strategy. Record crop stage, root development, radiation, humidity, airflow, nutrient EC and starting moisture alongside plant condition between irrigations.'],
  ['Is the top-to-bottom AFP gradient below 4% after saturation?','How can we compare air-filled porosity through a plug?'],
  ['MCCS does not publish a universal below-4% vertical AFP gradient. AFP results require an agreed saturation, drainage, sampling and calculation method. A top-versus-bottom comparison can be requested for a selected model and formulation.','Agree the saturation, drainage, sampling and calculation method. A top-versus-bottom AFP comparison can then be requested for the selected model and formulation.'],
  ['Does pH stay within plus or minus 0.2 in pure water with EC 0?','What should a pH stability assessment record?'],
  ['MCCS does not publish a universal plus-or-minus 0.2 drift guarantee. The result depends on water alkalinity, extraction ratio, soak time, temperature and formulation. Buyers can request an agreed pure-water soak protocol with starting and final pH recorded.','Record water alkalinity, extraction ratio, soak time, temperature and formulation. Agree a soak protocol and compare starting and final pH using the same measurement method.'],
  ['Can MCCS be stored for 18 months at 85% relative humidity without mold or expansion?','How should storage conditions be agreed?'],
  ['No universal 18-month claim at 85% relative humidity is published. Storage guidance and any project-specific shelf-life statement should be confirmed for the packaging format, warehouse temperature, humidity control and pallet protection used in the shipment.','Confirm storage guidance and any project-specific shelf life for the selected packaging, warehouse temperature, humidity control and pallet protection. Include the intended storage period in the purchasing discussion.'],
  ['Can pallets be stacked 10 layers with less than 1.5% expansion-volume loss?','How should pallet stacking and compression be evaluated?'],
  ['MCCS does not state a universal 10-layer or below-1.5% retention claim. Pallet configuration, carton strength, compression duration, route climate and product format must be reviewed together. Shipment-specific packing and load plans are coordinated before dispatch.','Review pallet configuration, carton strength, compression duration, route climate and product format together. Confirm the shipment-specific packing and load plan before dispatch.'],
  ['Does the bottom bevel fit standard 128-cell trays and support air pruning?','How do we confirm tray fit and drainage clearance?'],
  ['How do bulk density and AFP change over three cropping cycles?','What should a proposed reuse trial measure?'],
  ['No universal three-cycle decay rate is published. Reuse performance depends on crop duration, root loading, sanitation, irrigation chemistry and mechanical handling. Buyers planning reuse should run a multi-cycle trial and define density, AFP and structural-retention checkpoints in advance.','For a proposed reuse trial, record crop duration, root loading, sanitation, irrigation chemistry and handling. Agree the number of cycles and density, AFP and structural-retention checkpoints before testing.'],
  ['These images document applications, not guaranteed crop outcomes.','Explore the growing workflows and visible root-zone details, then plan samples for your crop.'],
  ['Avoid turning a study outcome into a universal performance guarantee.','Keep the study conditions alongside each result when planning your local trial.'],
  ['The record is observational. It does not provide a controlled comparison with another medium, rooting or survival percentages, a quantified growth improvement, or a fixed transplant-ready date. The individual views below illustrate different aspects of the application; they are not presented as matched before-and-after measurements.','This 57-day photographic record shows different aspects of the nursery application. Comparative rooting, survival and growth measurements were not supplied. Assess transplant readiness with your own plant and handling records.'],
  ['A material description does not replace measurements of pH, EC, hydration and drainage, and it does not establish a universal watering interval.','Use pH, EC, hydration and drainage measurements to set an irrigation interval for your nursery.'],
  ['水分与空气的平衡仍要根据苗圃条件验证。材料配方不能替代 pH、EC、吸水和排水测量，也不能直接推导出适用于所有环境的固定浇水间隔。','结合苗圃条件检查水气平衡，并通过 pH、EC、吸水和排水测量安排适合的浇水间隔。'],
  ['MCCS sales can then discuss a relevant sample route without changing protected product specifications.','MCCS sales can then recommend a sample route based on your crop, tray and purchasing requirements.'],
  ['These are application or material references, not model-specific performance tests. Confirm the CF model and tray fit separately.','Explore the application and material demonstrations, then compare the selected CF model with your actual tray.'],
  ['No universal value is published; validate by format.','Measure the selected format using the agreed drainage method.'],
  ['These Yunnan exhibition specimens show visible roots around molded plugs. Use the photographs as an application reference, then evaluate your crop and tray with samples. They do not establish a rooting time or a guaranteed result.','Explore visible roots around molded plugs in these Yunnan exhibition photographs. Use the gallery to prepare a sample trial for your own crop and tray.'],
  ['Start with the commercial selection guide, then compare tray fit, hydration, root handling and transplant performance in a controlled sample trial. Research results are presented with their test conditions so buyers can separate useful context from product guarantees.','Start with the commercial selection guide, then compare tray fit, hydration, root handling and transplant performance. Each research reference includes the conditions needed to interpret its results.'],
  ['A close-up of a rooted carnation cutting can help a nursery inspect plug handling and visible root distribution. It cannot, on its own, establish rooting speed, survival or a production specification.','Explore a rooted carnation cutting in a molded plug, with practical checks for tray handling, root distribution and nursery sample evaluation.'],
  ['Manufacturing-partner nursery photograph: roots are visible on the exposed sides and base of a molded plug. The photograph does not identify a CF model.','Manufacturing-partner nursery photograph showing roots along the plug sides and base. CF model not recorded.'],
  ['White roots are visible along the exposed sides and at the base. Only the photographed surfaces can be assessed; the internal root system is not shown.','White roots are visible along the exposed sides and at the base.'],
  ['This is one selected plant, not a measured batch. Appearance alone does not establish transplant readiness or performance after transplanting.','The photograph shows an individual plant. Include a representative group and post-transplant observations in your nursery evaluation.'],
  ['What remains unverified','Records to collect during your trial'],
  ["No matched control, root measurements, survival counts or irrigation records accompany this photograph. It does not prove faster rooting, a higher survival rate, less water use or the absence of root circling. The pictured plug's dimensions and exact model are unknown. Do not select a model from its apparent size relative to the hand.","This application photograph is supplied without a matched control, root measurements, survival counts or irrigation records. The plug model and dimensions are not recorded. For a purchasing comparison, record these details with the rooting dates and follow-up results."],
  ['Send your crop workflow, tray cavity drawing, trial quantity and destination. Sales can discuss candidate plugs, packaging and sample shipping; the photographed result is not a performance guarantee.','Send your crop workflow, tray cavity drawing, trial quantity and destination to discuss candidate plugs, packaging and sample shipping.'],
  ['Does this record show how many days rooting took?','How should we record rooting time?'],
  ['No. The rooting start date and photograph date are not recorded here. There is no verified rooting-duration claim.','Record the insertion date and assessment dates for your trial. The start and capture dates for this photograph were not supplied.'],
  ['Can the photograph be used to choose an exact CF model?','How do we choose a CF model?'],
  ['No. Use the catalog and supply the tray drawing, crop workflow and sample requirements. Confirm compatibility with physical samples.','Use the catalog and provide your tray drawing, crop workflow and sample requirements. Check compatibility with physical samples.'],
  ['Is this proof of a better result than another substrate?','How can we compare substrates fairly?'],
  ['No. A single photo without a matched comparison and batch records is an application reference, not comparative performance evidence.','Use comparable plants, a current-medium control and the same observation period. This photograph provides application context; comparative performance needs a recorded trial.'],
  ['What the photographs do not establish','Application record and trial scope'],
  ['The record does not document crop varieties, rooting dates, irrigation conditions, plug models or a control group. It cannot establish earlier rooting, absence of root circling, zero shedding or reduced transplant shock. A photograph also cannot measure air-filled porosity or EC.','Crop varieties, rooting dates, irrigation conditions and plug models were not recorded with these photographs. Use a controlled nursery trial to assess rooting, handling and transplant establishment; record porosity and EC with their measurement methods.'],
  ['They are visual application records, not a controlled comparison or a guarantee of nursery performance.','The gallery records visible application details; nursery performance is assessed in a separate crop trial.'],
  ['A dense external root network alone does not establish root health, transplant readiness or subsequent crop performance.','Assess root condition and readiness alongside plant health, handling and establishment after transplanting.'],
  ['This table is a purchasing framework, not a universal performance ranking. Buyers should compare shortlisted products in the same crop and operating conditions.','Use this purchasing framework to compare shortlisted products in the same crop and operating conditions.'],
  ['These results are useful for forming trial questions around root exposure, transplant handling, yield and energy use. They should not be treated as guaranteed outcomes for every MCCS model, crop, irrigation system or greenhouse. The study evaluated its stated molded coir formulation and PFAL conditions; commercial buyers should still run a controlled local trial.','The results apply to the molded coir formulation, crops and PFAL conditions tested in the study. Use them to plan a local comparison of root exposure, transplant handling, yield and energy use for your selected model.'],
  ['A clip length is not a guaranteed absorption time.','Measure wetting time from the start of water application in your own trial.'],
  ['The vapor demonstration is a visual observation, not a measurement of air-filled porosity, gas flow or root-zone oxygen. Request the relevant laboratory method if those values are procurement criteria.','The vapor demonstration shows a visible airflow effect. For procurement values such as air-filled porosity, gas flow or root-zone oxygen, request a defined laboratory measurement.'],
  ['These edited demonstrations do not replace a batch test or a complete crop record.','Use the edited demonstrations to plan the measurements in your batch and crop record.'],
  ['一张康乃馨扦插苗的近照，可以帮助苗圃查看基质块的取苗形态和可见根系分布，但不能单凭它确定生根速度、成活表现或生产规格。','查看康乃馨扦插苗的基质块形态与可见根系，并了解穴盘操作、根系观察和苗圃试用的评估要点。'],
  ['外露侧面与底部可见白色根系。只能观察画面中的表面，不能由此判断内部根系的完整状态。','基质块外露侧面与底部可见白色根系。'],
  ['这是一株经过选择的展示苗，而非整批测量记录。仅凭外观不能认定已经达到移栽标准，也不能推断移栽后的表现。','画面记录的是单株苗的状态。苗圃评估可增加代表性样本，并跟踪移栽后的定植表现。'],
  ['哪些结论尚不能确定','试用时需要补充哪些记录'],
  ['照片未附同条件对照、根系测量、成活数量或灌溉记录，不能证明生根更快、成活率更高、节水或完全没有盘根。图中基质块的尺寸与具体型号未知，不应根据它与手的相对大小直接选型。','这份应用照片未附同条件对照、根系测量、成活数量或灌溉记录，基质型号与尺寸也未标明。采购比较时，可将这些资料与生根日期、后续定植表现一并记录。'],
  ['请提供作物流程、穴盘穴孔图纸、试用数量和目的地。销售可协助讨论候选基质、包装及样品运输，照片中的表现不构成效果保证。','请提供作物流程、穴盘穴孔图纸、试用数量和目的地，沟通候选基质、包装及样品运输。'],
  ['这份记录能说明用了多少天生根吗？','试用时如何记录生根周期？'],
  ['不能。记录未提供开始生根的日期与拍摄日期，因此没有可核实的生根周期结论。','请记录扦插日期与各次观察日期。本照片未附生根起始和拍摄日期，可作为根系形态参考。'],
  ['可以根据照片直接确定 CF 型号吗？','如何选择适合的 CF 型号？'],
  ['不可以。请结合目录并提供穴盘图纸、作物流程和样品需求，再通过实物样品核对适配。','结合目录提供穴盘图纸、作物流程和样品需求，再通过实物样品核对适配。'],
  ['这是否证明优于其他基质？','如何比较不同基质的表现？'],
  ['不是。缺少同条件对照和批次记录的单张照片只是应用参考，不是性能对比证据。','使用可比较的苗、现用基质对照和相同观察周期。照片提供应用参考，性能比较则结合完整试用记录判断。'],
  ['不能仅凭照片确定的结论','应用记录与试用范围'],
  ['这组记录没有提供植物品种、生根日期、灌溉条件、产品型号或对照组，不能据此证明提前生根、没有盘根、零掉渣或减少移栽损伤。照片也不能测量透气孔隙率或 EC。','这组照片未附植物品种、生根日期、灌溉条件和产品型号。可通过同条件苗圃试用评估生根、操作及移栽表现，并按相应方法另行记录透气孔隙率与 EC。'],
  ['记录型号、样品批次、测试条件和方法。项目结果不能自动推广为所有批次或所有设施的性能承诺。','记录型号、样品批次、测试条件和方法，便于核对项目结果及后续批次。'],
  ['各样品的根系覆盖程度并不完全相同，因此应分别记录作物与繁育批次。仅凭外部根系密集，不能确定根系健康状态、移栽成熟度或后续生长效果。','各样品的根系覆盖程度有所不同，可分别记录作物与繁育批次，并结合植株状态、取苗操作及移栽后表现评估。'],
  ['Una fotografía de un esqueje de clavel enraizado ayuda a observar la manipulación del plug y la distribución visible de las raíces. Por sí sola no demuestra velocidad de enraizamiento, supervivencia ni una especificación de producción.','Observe un esqueje de clavel enraizado en un plug moldeado y prepare una evaluación de muestras centrada en la bandeja, las raíces y la manipulación.'],
  ['Qué no está verificado','Registros para su ensayo'],
  ['No se adjuntan un control comparable, mediciones de raíces, recuentos de supervivencia ni registros de riego. La imagen no demuestra enraizamiento más rápido, mayor supervivencia, ahorro de agua ni ausencia de raíces circulares. Se desconocen las dimensiones y el modelo exacto del plug; no seleccione el modelo por su tamaño aparente frente a la mano.','Esta fotografía de aplicación se facilitó sin control comparable, mediciones de raíces, recuentos de supervivencia ni registros de riego. El modelo y las dimensiones no constan. Registre estos datos y las fechas de enraizamiento durante su ensayo de compra.'],
  ['Envíe su proceso, plano de la cavidad, cantidad de prueba y destino. Ventas puede comentar plugs candidatos, embalaje y transporte; el resultado fotografiado no es una garantía de rendimiento.','Envíe su proceso, plano de la cavidad, cantidad de prueba y destino para consultar modelos candidatos, embalaje y transporte.'],
  ['تساعد صورة قريبة لعقلة قرنفل متجذرة في ملاحظة مناولة القالب وتوزيع الجذور الظاهرة. لكنها لا تثبت بمفردها سرعة التجذير أو نسبة البقاء أو مواصفات الإنتاج.','شاهد عقلة قرنفل متجذرة في قالب مصبوب، مع نقاط عملية لتقييم توافق الصينية وتوزيع الجذور ومناولة العينات في المشتل.'],
  ['ما الذي لم يتم التحقق منه؟','السجلات المطلوبة لتجربتك'],
  ['لا ترافق الصورة مقارنة متكافئة أو قياسات للجذور أو أعداد البقاء أو سجلات الري. لذلك لا تثبت تجذيراً أسرع أو بقاءً أعلى أو توفيراً للمياه أو غياب التفاف الجذور. أبعاد القالب وطرازه الدقيق غير معروفين؛ لا تختَر الطراز اعتماداً على حجمه الظاهر مقارنة باليد.','وردت صورة التطبيق دون مقارنة متكافئة أو قياسات للجذور أو أعداد البقاء أو سجلات الري. لم يُسجل طراز القالب أو أبعاده. سجّل هذه البيانات وتواريخ التجذير والنتائج اللاحقة ضمن تجربة الشراء.'],
  ['أرسل طريقة العمل ورسم تجويف الصينية وكمية التجربة والوجهة. يمكن للمبيعات مناقشة القوالب المرشحة والتعبئة والشحن؛ النتيجة المصورة ليست ضماناً للأداء.','أرسل طريقة العمل ورسم تجويف الصينية وكمية التجربة والوجهة لمناقشة القوالب المرشحة والتعبئة والشحن.']
];
const escape = text => text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const variants = pairs.flatMap(([a,b])=>[[a,b],[escape(a),escape(b)],[JSON.stringify(a).slice(1,-1),JSON.stringify(b).slice(1,-1)]]);
function review(file) {
  let before = fs.readFileSync(file,'utf8'), after = before;
  for (const [a,b] of variants) after = after.replaceAll(a,b);
  if (after !== before) {fs.writeFileSync(file,after);console.log(file);}
}
function walk(dir) {
  for (const e of fs.readdirSync(dir,{withFileTypes:true})) {
    if (e.name.startsWith('.') || ['assets','data','docs','scripts','output','outputs','reports','tmp'].includes(e.name)) continue;
    const file = path.join(dir,e.name);
    if (e.isDirectory()) walk(file);
    else if (e.name==='index.html') review(file);
  }
}
walk('.');
for (const name of ['carnation-guide.json','factory-demonstrations.json','orchid-locales.json','strawberry-locales.json']) review('data/'+name);
for (const name of ['generate-seo-authority-pages.mjs','sync-orchid-guide.mjs','sync-factory-demonstrations.mjs','sync-localized-trust-pages.mjs','generate-cn-site.mjs','normalize-site-content.mjs']) review('scripts/'+name);
