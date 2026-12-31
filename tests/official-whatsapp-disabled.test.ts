import assert from 'node:assert';
import { WHATSAPP_ENABLED, WHATSAPP_NUMBER, WHATSAPP_URL, whatsappUrl } from '../utils/socialLinks.ts';

// Official WhatsApp stays disabled until the owner confirms the correct
// public number and the live button is tested. No visitor message may
// reach a legacy or personal number; contact CTAs go to /contact.
assert.equal(WHATSAPP_ENABLED, false);
assert.equal(WHATSAPP_NUMBER, '');
assert.equal(whatsappUrl(), '/contact');
assert.equal(whatsappUrl('Hello SmartPE India'), '/contact');
assert.equal(WHATSAPP_URL, '/contact');
assert.ok(!whatsappUrl().includes('wa.me'));
console.log('official-whatsapp-disabled tests pass');
