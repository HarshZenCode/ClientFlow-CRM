// Open-licence photos from Lorem Picsum (images are Unsplash-licensed; free to use).
// Each URL is fixed by its seed, so the same photo appears every time.
// To change a picture, replace its seed or use any other direct image URL.
const photo = (seed, width, height) => `https://picsum.photos/seed/${seed}/${width}/${height}`;

export const IMAGES = {
  loginSide: photo('clientflow-login-workspace', 1000, 1400),
  landingFeature: photo('clientflow-pipeline-review', 1200, 900),
  landingLeads: photo('clientflow-leads-module', 1200, 900),
  landingPipeline: photo('clientflow-pipeline-module', 1200, 900),
  landingCustomers: photo('clientflow-customers-module', 1200, 900),
  landingTasks: photo('clientflow-tasks-module', 1200, 900),
  landingReports: photo('clientflow-reports-module', 1200, 900),
  landingTeam: photo('clientflow-team-collab', 1200, 900),
  landingStartup: photo('clientflow-startup-office', 800, 600),
  landingAgency: photo('clientflow-agency-studio', 800, 600),
  landingField: photo('clientflow-field-sales', 800, 600),
  landingConsult: photo('clientflow-consulting-meeting', 800, 600),
  featuresBanner: photo('clientflow-features-desk', 1600, 640),
  aboutTeam: photo('clientflow-about-team', 1400, 700),
  contactBanner: photo('clientflow-contact-office', 1400, 560),
};
