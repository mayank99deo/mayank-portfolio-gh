// The "New issue" sidebar: who reads it, how the reply comes, and how to reach him directly. Server rendered: the
// phone number is published only here and on /resume, and never passes through an island.
import { profile } from "@content/site";
import { Octicon } from "@/components/shell/icons";

export function ContactSide() {
  const first = profile.name.split(" ")[0];
  return (
    <aside className="ct-side" aria-label="About this conversation">
      <section className="ct-side-sec ct-side-quiet">
        <h2>Assignee</h2>
        <p className="ct-who">
          <span className="face" aria-hidden="true">
            <img
              src={profile.avatar.face}
              alt=""
              width={24}
              height={24}
              loading="lazy"
              decoding="async"
            />
          </span>
          {first}
        </p>
      </section>
      <section className="ct-side-sec ct-side-quiet">
        <h2>Reply by</h2>
        <p>Email</p>
      </section>
      <section className="ct-side-sec">
        <h2>Reach me directly</h2>
        <ul className="ct-direct">
          <li>
            <Octicon name="mail" />
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
          </li>
          <li>
            <Octicon name="mobile" />
            <a href={profile.phone.tel}>{profile.phone.display}</a>
          </li>
        </ul>
      </section>
    </aside>
  );
}
