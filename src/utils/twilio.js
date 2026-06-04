/**
 * Utility to send SMS or WhatsApp notifications via Twilio REST API.
 * Since this is an Electron/desktop React app, we can fetch the Twilio API directly.
 */

export const getTwilioSettings = () => {
  const saved = localStorage.getItem('twilio_settings');
  return saved ? JSON.parse(saved) : {
    enabled: false,
    mode: 'sms', // 'sms' | 'whatsapp'
    accountSid: '',
    authToken: '',
    senderNumber: '', // e.g. +1234567890 or whatsapp:+14155238886
    template: 'Hello {name}, you are successfully registered for {event} on {date} at {time}.'
  };
};

export const saveTwilioSettings = (settings) => {
  localStorage.setItem('twilio_settings', JSON.stringify(settings));
};

export const sendTwilioNotification = async (recipientPhone, templateData) => {
  const settings = getTwilioSettings();
  if (!settings.enabled) {
    return { success: false, message: 'Notifications are disabled in settings.' };
  }

  const { accountSid, authToken, senderNumber, mode, template } = settings;

  if (!accountSid || !authToken || !senderNumber) {
    return { success: false, message: 'Twilio configuration is incomplete.' };
  }

  if (!recipientPhone) {
    return { success: false, message: 'Recipient phone number is missing.' };
  }

  // Format template message
  let body = template
    .replace(/{name}/g, templateData.name || '')
    .replace(/{event}/g, templateData.eventTitle || '')
    .replace(/{date}/g, templateData.eventDate || '')
    .replace(/{time}/g, templateData.eventTime || '');

  // Format sender and recipient numbers for WhatsApp if required
  let from = senderNumber.trim();
  let to = recipientPhone.trim();

  if (mode === 'whatsapp') {
    if (!from.startsWith('whatsapp:')) {
      from = `whatsapp:${from}`;
    }
    if (!to.startsWith('whatsapp:')) {
      to = `whatsapp:${to}`;
    }
  }

  const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

  // Create Form data for Twilio API
  const formData = new URLSearchParams();
  formData.append('From', from);
  formData.append('To', to);
  formData.append('Body', body);

  try {
    // Basic Auth
    const authHeader = 'Basic ' + btoa(`${accountSid}:${authToken}`);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': authHeader
      },
      body: formData.toString()
    });

    const data = await response.json();

    if (response.ok) {
      return { success: true, message: `Notification sent successfully via Twilio ${mode.toUpperCase()}!`, sid: data.sid };
    } else {
      return { 
        success: false, 
        message: data.message || `Twilio Error ${data.code}: ${data.more_info}` 
      };
    }
  } catch (error) {
    console.error('Twilio notification error:', error);
    return { success: false, message: `Network error: ${error.message}` };
  }
};
