import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useEventContext } from '../context/EventContext';
import { CreditCard, Landmark, DollarSign, Download, Check, AlertCircle, X } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import './ClientBilling.css';

export default function ClientBilling() {
  const { user } = useAuth();
  const { events, billingRequests, payBillingRequest } = useEventContext();
  const { notify } = useNotification();

  const [payingBill, setPayingBill] = useState(null);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  // Filter bills directed to this client or associated with their owned events
  const myBills = billingRequests.filter(b => {
    const event = events.find(e => e.id === b.eventId);
    const isOwner = event && event.clientId === user?.id;
    const isEmailMatched = b.clientEmail.toLowerCase() === user?.email.toLowerCase();
    return isOwner || isEmailMatched;
  });

  const handlePayClick = (bill) => {
    setPayingBill(bill);
  };

  const handleMockPaymentSubmit = (e) => {
    e.preventDefault();
    if (!cardNumber || !expiry || !cvv) {
      notify.error('Payment Error', 'Please complete all card details to authorize payment.');
      return;
    }

    // Call pay billing request API in EventContext
    payBillingRequest(payingBill.id);
    notify.success('Payment Captured', `Successfully paid $${payingBill.amount.toLocaleString()} for the event! Outstanding dues cleared.`);
    setPayingBill(null);
    setCardNumber('');
    setExpiry('');
    setCvv('');
  };

  const handleDownloadInvoice = (bill, event) => {
    notify.success('Invoice Downloaded', `Invoice for ${event?.title || 'Event'} has been generated and saved locally!`);
    
    // Simple printable window trigger as mock invoice download
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice - Evntify Event Management</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #333; padding: 40px; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #66fcf1; padding-bottom: 20px; }
            .logo { font-size: 24px; font-weight: bold; color: #0b0c10; }
            .invoice-details { margin: 30px 0; font-size: 14px; line-height: 1.6; }
            .bill-table { width: 100%; border-collapse: collapse; margin-top: 30px; }
            .bill-table th, .bill-table td { border: 1px solid #ddd; padding: 12px; text-align: left; }
            .bill-table th { background-color: #f2f2f2; }
            .footer { margin-top: 50px; font-size: 12px; color: #777; text-align: center; border-top: 1px solid #ddd; padding-top: 20px; }
          </style>
        </head>
        <body onload="window.print()">
          <div class="header">
            <div class="logo">EVNTIFY INC.</div>
            <div style="text-align: right;">
              <strong>INVOICE #${bill.id}</strong><br/>
              Date: ${new Date(bill.timestamp).toLocaleDateString()}
            </div>
          </div>
          <div class="invoice-details">
            <strong>Billed To:</strong> ${user?.name} (${bill.clientEmail})<br/>
            <strong>Event:</strong> ${event?.title || 'Private Booking'}<br/>
            <strong>Requested By:</strong> ${bill.requestedByName}<br/>
            <strong>Payment Status:</strong> ${bill.dueStatus.toUpperCase()}
          </div>
          <table class="bill-table">
            <thead>
              <tr>
                <th>Description</th>
                <th>Fee / Price</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Event Management fees, layout licensing, & reservation structures</td>
                <td>$${bill.amount.toLocaleString()}</td>
              </tr>
              <tr>
                <td><strong>Total Dues</strong></td>
                <td><strong>$${bill.amount.toLocaleString()}</strong></td>
              </tr>
            </tbody>
          </table>
          <div class="footer">
            Thank you for choosing Evntify. Premium Event Management Solutions.
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="billing-container animate-fade-in">
      <div className="billing-header">
        <div>
          <h1>Dues & Invoices</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
            Review outstanding service bills, make secure card payments, and manage invoices.
          </p>
        </div>
      </div>

      <div className="billing-panels-layout">
        {/* Outstanding Invoices List */}
        <div className="glass-panel billing-card">
          <h3 style={{ marginBottom: '20px' }}>Active Billing Invoices ({myBills.length})</h3>

          {myBills.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)' }}>
              <CreditCard size={40} style={{ marginBottom: '12px', opacity: 0.5 }} />
              <p>No billing invoices or payment requests registered.</p>
            </div>
          ) : (
            <div className="billing-items-list">
              {myBills.map(bill => {
                const event = events.find(e => e.id === bill.eventId);
                const isPaid = bill.dueStatus === 'paid';
                
                return (
                  <div key={bill.id} className={`billing-item ${isPaid ? 'paid' : 'due'}`}>
                    <div style={{ flex: 1 }}>
                      <div className="bill-top-row">
                        <strong className="bill-title">{event?.title || 'Private Coordination'}</strong>
                        <span className={`status-badge ${bill.dueStatus}`}>
                          {bill.dueStatus}
                        </span>
                      </div>

                      {/* Payment Notification Logic */}
                      <p className="billing-origin-message">
                        {bill.requestedByRole === 'event_manager' ? (
                          <span><strong>{bill.requestedByName}</strong> (Event Manager) requested payment for this event.</span>
                        ) : (
                          <span><strong>Event Management</strong> requested payment/due for this event.</span>
                        )}
                      </p>

                      <div className="bill-meta-row">
                        <span>Due Amount: <strong>${bill.amount.toLocaleString()}</strong></span>
                        <span>Date Requested: {new Date(bill.timestamp).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="bill-actions-col">
                      {!isPaid && (
                        <button className="btn btn-primary" onClick={() => handlePayClick(bill)}>
                          <CreditCard size={14} /> Pay Due
                        </button>
                      )}
                      <button className="btn btn-outline" onClick={() => handleDownloadInvoice(bill, event)}>
                        <Download size={14} /> Invoice
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Credit Card Payment Modal */}
      {payingBill && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h2>Secure Payment Portal</h2>
              <button className="close-btn" onClick={() => setPayingBill(null)}>
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleMockPaymentSubmit} className="onboard-form">
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', background: 'rgba(102, 252, 241, 0.04)', padding: '12px', borderRadius: '8px', marginBottom: '16px', border: '1px solid rgba(102, 252, 241, 0.1)' }}>
                <Landmark size={18} color="var(--accent-color)" />
                <span style={{ fontSize: '13px' }}>Paying: <strong>${payingBill.amount.toLocaleString()}</strong> for <strong>{events.find(e => e.id === payingBill.eventId)?.title}</strong></span>
              </div>

              <div className="input-group">
                <label>Cardholder Name</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Clark Kent"
                  defaultValue={user?.name}
                  required
                />
              </div>

              <div className="input-group">
                <label>16-Digit Card Number</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="0000 0000 0000 0000"
                  maxLength={16}
                  value={cardNumber}
                  onChange={e => setCardNumber(e.target.value.replace(/\D/g, ''))}
                  required
                />
              </div>

              <div className="form-row-2col">
                <div className="input-group">
                  <label>Expiry Date</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="MM/YY"
                    maxLength={5}
                    value={expiry}
                    onChange={e => setExpiry(e.target.value)}
                    required
                  />
                </div>
                <div className="input-group">
                  <label>CVV / CVC Code</label>
                  <input
                    type="password"
                    className="input-field"
                    placeholder="123"
                    maxLength={3}
                    value={cvv}
                    onChange={e => setCvv(e.target.value.replace(/\D/g, ''))}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '20px' }}>
                <Check size={16} /> Authorize & Clear Bill
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
