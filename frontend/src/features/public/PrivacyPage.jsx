import LegalPage from './LegalPage.jsx';
import { SITE } from '../../config/site.js';

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro={`This policy explains what personal information ${SITE.name} handles, why, and the choices you have.`}
      sections={[
        { heading: 'Information we process', body: [
          'Account information: name, work email address, phone number (optional), role and password hash, provided by your administrator or by you in Settings.',
          'Business records you enter: leads, customers, companies, deals, tasks, activities and notes. These belong to your organisation, which is the data controller for them.',
          'Technical information: session cookies needed to keep you signed in, and standard server logs that record request times and error events.',
        ] },
        { heading: 'How we use it', body: [
          'To provide the service: sign you in, show your records, calculate dashboards and reports, and send CSV exports you request.',
          'To keep the service secure: detect repeated failed sign-in attempts and protect against forged requests.',
          'We do not sell personal information and do not use your business records for advertising.',
        ] },
        { heading: 'Cookies', body: [
          'We use strictly necessary cookies only: a session cookie that keeps you signed in, a refresh cookie that renews your session, and a security token that protects form submissions.',
          'Theme and display preferences are stored in your browser on your device. They contain no personal data.',
        ] },
        { heading: 'Sharing', body: [
          'We share information only with service providers that run the infrastructure, under agreements that limit their use, or when the law requires it.',
        ] },
        { heading: 'Retention', body: [
          'Records you archive remain available for reporting until your organisation deletes them. Account information is kept while the account is active and removed on request, subject to legal obligations.',
        ] },
        { heading: 'Your rights', body: [
          `You can ask to access, correct or delete your personal information by writing to ${SITE.supportEmail}. Where your organisation controls the data, we will forward the request to them.`,
        ] },
        { heading: 'Security', body: [
          'Passwords are stored as irreversible hashes. Access to records is limited by role. Traffic should be served over HTTPS in production.',
        ] },
        { heading: 'Changes and contact', body: [
          `We will update this page when practices change and show the new date at the top. Questions: ${SITE.supportEmail}.`,
        ] },
      ]}
    />
  );
}
