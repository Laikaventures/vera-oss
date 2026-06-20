// Manual mock for the `twilio` SDK (auto-applied by Jest for node_modules).
// WhatsappService logic runs for real; the message payload is captured here
// instead of being sent over WhatsApp.
const __sent = [];

class Twilio {
  constructor(sid, token) {
    this.sid = sid;
    this.token = token;
    this.messages = {
      create: async (options) => {
        __sent.push(options);
        return { sid: `SM_test_${__sent.length}` };
      },
    };
  }
}

function twilio(sid, token) {
  return new Twilio(sid, token);
}

twilio.Twilio = Twilio;
twilio.__sent = __sent;
twilio.__reset = () => {
  __sent.length = 0;
};

module.exports = twilio;
module.exports.Twilio = Twilio;
module.exports.__sent = __sent;
module.exports.__reset = twilio.__reset;
