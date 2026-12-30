# MyPay integration

Flow: site books (create_web_booking) -> pay-create (edge function) -> MyPay checkout -> pay-webhook marks booking paid.
App flow: book_session -> pay-create with `src: 'app'` and the patient's sign-in -> MyPay checkout -> back to /app/?pay=INVOICE -> pay-webhook marks the booking paid -> the app shows "confirmed". Until then the app shows the booking as held and unpaid.
The app flow needs rawwa-database migration 20261230_app_payment.sql and the pay-create / pay-webhook versions from the same pull request.

Supabase secrets (set in dashboard > Edge Functions > Secrets, never in code):
- MYPAY_CLIENT_ID, MYPAY_SECRET_ID  (from the MyPay merchant dashboard)
- MYPAY_WEBHOOK_SECRET              (webhook signing secret from MyPay dashboard)
- MYPAY_SANDBOX                     (yes = sandbox [default], no = production)
- MYPAY_RETURN_BASE                 (optional, default https://rawwa.ly)

Webhook URL to register in MyPay: https://tqzfjpqzjwydfurhwopb.supabase.co/functions/v1/pay-webhook
Gateway mapping (site payment method index -> MyPay alias): 2 sadad, 3 moamalat, 4 edfali, 5 mobicash, 6 masrafi-pay, 7 yasr-pay, 10 sahary-pay.
