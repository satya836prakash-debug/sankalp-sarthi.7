लगाने के स्टेप:
1. Neon के SQL Editor में schema.sql चलाएँ।
2. Vercel > Settings > Environment Variables में DATABASE_URL (पहले से हो तो नाम जाँचें) और JWT_SECRET (लंबा रैंडम टेक्स्ट) रखें।
3. api फोल्डर और auth.js प्रोजेक्ट में डालें। package.json पहले से है तो सिर्फ dependencies जोड़ें।
4. index.html में </body> से पहले: <script src="auth.js"></script>
5. script.js में जहाँ AI को सवाल भेजते हैं, वहाँ यह लाइन जोड़ें: window.saveHistory?.(सवाल_वाला_variable);
6. दोबारा डिप्लॉय करें।
