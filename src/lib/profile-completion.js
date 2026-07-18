export function hasRequiredProfileFields(profile, role) {
  if (!profile || !role) return false;

  const requiredCommon = [
    profile.phone,
    profile.national_id,
    profile.location,
    profile.date_of_birth,
    profile.age,
    profile.profile_picture_url,
  ];

  const hasCommon = requiredCommon.every((value) => String(value || "").trim().length > 0);
  if (!hasCommon) return false;

  if (role === "attendee") {
    const hasSkills = Array.isArray(profile.skills) && profile.skills.length > 0;
    const hasAbout = String(profile.about || "").trim().length > 0;
    return hasSkills && hasAbout;
  }

  return true;
}

export function isProfileComplete(profile, role) {
  return profile?.complete === true && hasRequiredProfileFields(profile, role);
}

export function getProfileSetupPath(role) {
  if (role === "employer") return "/employer/profile-setup";
  if (role === "attendee") return "/attendee/profile-setup";
  return "/setup";
}
