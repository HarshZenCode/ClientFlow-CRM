import LegalPage from './LegalPage.jsx';
import { SITE } from '../../config/site.js';

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      intro={`These terms apply when you use ${SITE.name}. By signing in, you agree to them.`}
      sections={[
        { heading: 'Accounts', body: [
          'Accounts are issued to individuals by an organisation administrator. Keep your password confidential and tell us promptly if you believe it has been compromised.',
          'You are responsible for activity under your account.',
        ] },
        { heading: 'Acceptable use', body: [
          'Use the service only for lawful business purposes. Do not attempt to access records you are not authorised to see, probe or disrupt the service, or upload malicious content.',
          'Do not import contact data you do not have the right to use.',
        ] },
        { heading: 'Your data', body: [
          'You keep ownership of the records you enter. You grant us the rights needed to store and process them to provide the service.',
          'You can export your records as CSV at any time.',
        ] },
        { heading: 'Availability', body: [
          'We work to keep the service available but do not guarantee uninterrupted access. We may perform maintenance and will try to give notice when it affects you.',
        ] },
        { heading: 'Reports and figures', body: [
          'Dashboards and reports are calculated from the records in the system. Booked revenue reflects deals marked won; it is not a record of payments received.',
        ] },
        { heading: 'Termination', body: [
          'Your organisation may deactivate accounts at any time. We may suspend access that breaks these terms.',
        ] },
        { heading: 'Liability', body: [
          'To the extent permitted by law, the service is provided as is, and we are not liable for indirect or consequential losses.',
        ] },
        { heading: 'Changes and contact', body: [
          `We may update these terms and will change the date at the top. Questions: ${SITE.supportEmail}.`,
        ] },
      ]}
    />
  );
}
