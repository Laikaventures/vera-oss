// Manual mock for the `resend` SDK (auto-applied by Jest for node_modules).
// Keeps all of EmailsService's logic real (CC resolution, attachments, status
// transitions) while capturing the outbound payload instead of hitting the wire.
const __sent = [];

class Resend {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.emails = {
      send: async (options) => {
        __sent.push(options);
        return { data: { id: `re_test_${__sent.length}` }, error: null };
      },
    };
  }
}

module.exports = {
  Resend,
  __sent,
  __reset: () => {
    __sent.length = 0;
  },
};
