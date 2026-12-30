export const LEGAL_CONTENT = Object.freeze({
  privacy: Object.freeze({
    title: "Privacy",
    body: `<p><strong>Last updated:</strong> December 2026</p>
      <p>WAVELY is a New Year 2027 keepsake for collecting personal wishes. This notice explains what WAVELY stores, who can see it, and the choices you have. WAVELY does not use analytics, advertising trackers, or third-party tracking cookies.</p>
      <h3>What WAVELY stores</h3>
      <ul>
        <li><strong>Bottle details:</strong> the owner’s display name, bottle title, optional introductory note, appearance choices, privacy/visibility setting, wish count, and timestamps.</li>
        <li><strong>Wishes:</strong> the sender’s signed display name, Facebook profile link, Instagram profile link, message, category, note appearance, consent confirmation, timestamps, and read/saved state.</li>
        <li><strong>Owner key:</strong> generated in your browser when you create a bottle. WAVELY stores only a SHA-256 hash on the server; the key itself is kept in your browser’s local storage and, if you choose, in a backup file you download. The owner key is never included in the share link.</li>
        <li><strong>Technical request data:</strong> the hosting and database providers process standard request information (such as IP address, headers, and timestamps) to deliver and protect the service. WAVELY does not sell personal information.</li>
      </ul>
      <h3>Who can see a bottle and its wishes</h3>
      <ul>
        <li><strong>Bottle page:</strong> anyone with the bottle link can open the bottle page and see the owner’s display name, bottle title, and appearance. The introductory note is shown to visitors only when the owner chooses “Anyone With the Link.”</li>
        <li><strong>Only Me (owner-only):</strong> the owner can read received wishes. Visitors can leave a wish but cannot read other wishes.</li>
        <li><strong>Anyone With the Link (link-access):</strong> anyone with the bottle link can read the wishes inside, including senders’ signed display names, Facebook profile links, Instagram profile links, and messages. The owner can change this setting at any time; wishes already stored follow the new setting.</li>
        <li><strong>Display names and social profile links are not verified:</strong> names, Facebook profile links, and Instagram profile links are typed by the people who create the bottle or leave a wish. WAVELY does not fetch or verify Facebook or Instagram profiles, does not use Facebook or Instagram APIs or OAuth, does not verify identities, and does not provide complete anonymity. Your words, chosen display name, and social profile links may be seen by the owner and, depending on the visibility setting, by anyone with the link.</li>
      </ul>
      <h3>Who can access stored data</h3>
      <p>WAVELY has no user accounts and no customer-support account system. The person operating this WAVELY deployment may access stored bottle and wish data when needed to run, secure, debug, or maintain the service, to investigate abuse, or where required by law. Messages are stored as readable text in the configured Upstash Redis database; they are not end-to-end encrypted.</p>
      <h3>Deleting data and keeping your key</h3>
      <ul>
        <li>The bottle owner can delete individual wishes from the owner view and can delete the whole bottle using the owner key. Deleted wishes and bottles are removed from WAVELY’s active storage.</li>
        <li>Backups, logs, or replicas held by hosting or infrastructure providers may persist for a limited period under their own policies.</li>
        <li>Because WAVELY has no accounts, anyone with the owner key can manage the bottle. Keep your owner key and backup file private. WAVELY cannot recover or reset a lost owner key.</li>
        <li>Demo and example views on the homepage run only in your browser tab; anything entered there is not sent to the server.</li>
      </ul>
      <h3>Choices and contact</h3>
      <p>You can change a bottle’s visibility or pause new wishes from the owner view, and delete wishes or the bottle at any time with the owner key. For privacy questions, contact the person who shared the WAVELY link or operates this deployment. This notice describes this deployment and does not claim any formal certification or compliance program.</p>`,
  }),
  terms: Object.freeze({
    title: "Terms",
    body: `<p><strong>Last updated:</strong> December 2026</p>
      <p>WAVELY is a personal New Year 2027 keepsake for collecting kind, signed wishes from people you choose. It is not a social network, public feed, or discovery service. By using WAVELY, you agree to these terms.</p>
      <h3>Using WAVELY</h3>
      <ul>
        <li>You must be old enough to use the service responsibly in your location, or have permission from a parent or guardian.</li>
        <li>Create bottles and leave wishes only for people who welcome them. Do not harass, threaten, impersonate, defame, spam, or share someone else’s private information without permission.</li>
        <li>Do not attempt to break, overload, scrape, or bypass WAVELY’s security, rate limits, or owner-key protections.</li>
        <li>You are responsible for the display names, bottle details, and wishes you submit, and for keeping your owner key private.</li>
      </ul>
      <h3>Content and availability</h3>
      <ul>
        <li>You keep whatever rights you have in the words you write. By submitting a bottle or wish, you allow WAVELY to store and display that content as needed to run the bottle and its privacy settings.</li>
        <li>WAVELY is a small personal project provided “as is” and “as available,” without warranties or guarantees of uptime, data retention, or fitness for a particular purpose.</li>
        <li>The operator may remove content or pause or discontinue the service when needed to protect people, prevent abuse, or maintain the service.</li>
        <li>WAVELY is not a backup service. Keep your own copy of anything important, including your owner key backup.</li>
      </ul>
      <h3>Privacy and changes</h3>
      <p>Our Privacy notice explains what is stored, who can see it, and how deletion works. WAVELY does not provide complete anonymity. These terms and the Privacy notice may be updated as the service changes; the updated version will be shown in the Legal dialog with a new date.</p>`,
  }),
});

export function getLegalContent(kind) {
  return LEGAL_CONTENT[kind] ?? null;
}
