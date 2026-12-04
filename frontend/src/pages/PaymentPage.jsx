import ReceiptPageContent from "../components/receipt/ReceiptPageContent";

function PaymentPage(props) {
  return <ReceiptPageContent {...props} documentType="Payment" />;
}

export default PaymentPage;
