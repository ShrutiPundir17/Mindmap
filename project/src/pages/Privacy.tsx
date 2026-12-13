import { format, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';
import { CONTACT_EMAIL, MIN_AGE, OPERATOR, POLICY_DATE } from '../lib/policy';

// Describes what the app really does. Any change to what is stored, for how
// long, or who receives it must be made here too, with a new POLICY_DATE.
export default function Privacy() {
  const contact = CONTACT_EMAIL.endsWith('@example.com') ? (
    <>{CONTACT_EMAIL} (a sample address: the real one is coming soon)</>
  ) : (
    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
  );
  return (
    <article className="card prose animate-fade-in">
      <h1 className="page-title">Privacy policy</h1>
      <p>Last changed {format(parseISO(POLICY_DATE), 'd MMMM yyyy')}</p>

      <h2>In short</h2>
      <ul>
        <li>What you write is stored so that you can see it again. It is never sold, and never used for advertising.</li>
        <li>There are no advertising or tracking tools in MindMate.</li>
        <li>Other people using MindMate can't see what you save.</li>
        <li>You can download or delete everything at any time.</li>
      </ul>

      <h2>Who is responsible</h2>
      <p>
        MindMate is run by {OPERATOR}. For questions, requests or complaints about your privacy, write to {contact}.
        You will get an answer within 30 days.
      </p>

      <h2>What is stored</h2>
      <p>With your account, when you use these parts of MindMate:</p>
      <ul>
        <li>Your name, email address and avatar, when you joined, when you last signed in, and the version of this policy you agreed to. Your password is stored only in a scrambled form that can't be read.</li>
        <li>Moods: the mood, its strength, your notes and the time.</li>
        <li>Habits, and the days you did them.</li>
        <li>Chat: your messages, the replies, and whether crisis helplines were shown.</li>
      </ul>
      <p>
        Moods, notes and chats can say a lot about your health. They are stored only because you choose to write
        them, and used only to show them back to you, with your charts, streaks and suggestions.
      </p>
      <p>
        In your browser, MindMate keeps you signed in and remembers the country you choose for helplines. Your
        country is first guessed from your device's time zone. Neither the guess nor your choice is sent to us.
      </p>

      <h2>The chat</h2>
      <p>
        Chat replies are prepared in advance and chosen by the app on your device. Nobody reads your messages as you
        write, and they aren't sent to an AI company. If a message contains certain words about suicide or self-harm,
        the app shows crisis helplines. It doesn't alert anyone, so please contact a helpline yourself.
      </p>

      <h2>When something breaks</h2>
      <p>
        The app reports the type of error, the page, the place in our code and the app version. It never includes
        your name, account or anything you wrote. These counts are deleted after about 90 days.
      </p>

      <h2>Who else handles your information</h2>
      <ul>
        <li><a href="https://supabase.com/privacy">Supabase</a> stores accounts and saved information, in Singapore, and sends account emails.</li>
        <li><a href="https://vercel.com/legal/privacy-policy">Vercel</a> delivers the website. It never receives your moods, notes, habits or chats.</li>
      </ul>
      <p>
        Like any website host, both see technical details such as your internet (IP) address. They may handle
        information in other countries. Nobody else receives your information, unless the law requires it.
      </p>
      <p>Links to helplines and other websites take you to services with their own privacy policies.</p>

      <h2>How it is protected</h2>
      <p>
        Information is encrypted on its way to us and where it is stored, and the database lets each account reach
        only its own records. It is not end-to-end encrypted: {OPERATOR}, who runs the database, is technically able
        to open it, and will not read what you wrote unless you ask for help that needs it. No service can promise
        perfect security. Anyone who can use your unlocked device can see your MindMate, so sign out on shared ones.
      </p>

      <h2>How long it is kept</h2>
      <p>
        Until you delete it. Deleting your account removes it and everything saved with it straight away. Our
        hosts' technical logs can last a little longer before they expire.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li><strong>See and keep a copy:</strong> Profile, Settings, Export My Data.</li>
        <li><strong>Delete one mood or habit:</strong> the bin next to it. <strong>Delete your chat:</strong> Clear chat, at the top of the chat.</li>
        <li><strong>Delete everything:</strong> Profile, Settings, Delete Account. This also withdraws your consent.</li>
        <li><strong>Change your name:</strong> on your profile.</li>
        <li><strong>Anything else,</strong> such as a correction or a complaint: write to {contact}. You can also complain to your country's data protection authority.</li>
      </ul>

      <h2>Age</h2>
      <p>MindMate is for people aged {MIN_AGE} or over. If you learn that someone younger has an account, please tell us and we will delete it.</p>

      <h2>Not a substitute for professional care</h2>
      <p>
        MindMate is a self-care tool. It doesn't diagnose or treat anything, and nobody watches your entries. If you
        are struggling, please talk to a health professional. In a crisis, use a helpline or your local emergency
        number: see <Link to="/emergency">crisis support</Link>.
      </p>

      <h2>Changes</h2>
      <p>If this policy changes, the date at the top changes too. If a change affects what happens to information you already saved, we will tell you in the app or by email first.</p>
    </article>
  );
}
