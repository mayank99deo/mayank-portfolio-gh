// His round face crop on the wall, as on the header: the slip's "who wrote this".
import { profile } from "@content/site";

export function Face() {
  return (
    <span className="face" aria-hidden="true">
      <img src={profile.avatar.face} alt="" width={64} height={64} loading="lazy" decoding="async" />
    </span>
  );
}
