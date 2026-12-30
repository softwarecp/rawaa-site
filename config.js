/* إعدادات الموقع: عدّلها فقط */
window.RW_SITE={
  supabaseUrl:"https://tqzfjpqzjwydfurhwopb.supabase.co",      // نفس رابط مشروع Supabase المستخدم في التطبيق
  supabaseKey:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRxemZqcHF6and5ZGZ1cmh3b3BiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1NDc0NjMsImV4cCI6MjExMjEyMzQ2M30.aSF2MKXXa-KaOBCH3sa30noPyFV5tpoWNqyjAGe1FPI",      // مفتاح anon العلني
  whatsapp:"218912565254",       // رقم واتساب العيادة بصيغة دولية بدون +، مثال: 218910000000
  phone:"+218 91 256 5254",          // رقم الهاتف الظاهر في الموقع
  iceServers:null,     // اختياري: خوادم TURN لتحسين الاتصال خلف الشبكات المغلقة، مثل [{urls:"turn:...",username:"..",credential:".."}]
  appBase:"",          // اتركه فارغاً إن رُفع التطبيق في مجلدي app/ و portal/ داخل نفس الموقع (الافتراضي). أو ضع رابطاً كاملاً مثل "https://app.rawwa.ly/"
  email:"info@rawwa.ly",
  address_ar:"بنغازي، ليبيا",
  address_en:"Benghazi, Libya"
};

/* التطبيق (app/) وبوابة الطبيب والإدارة (portal/) يقرآن نفس الإعدادات من هنا — لا حاجة لتعديل ملف آخر */
window.RW_CFG={url:window.RW_SITE.supabaseUrl,key:window.RW_SITE.supabaseKey};
