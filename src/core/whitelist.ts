import { getSetting } from "./config";

export const isUserAllowed = (userId: string | undefined) => {
    if (!getSetting("vscord.whitelist.enabled")) return true;

    const listed = !!userId && !!getSetting("vscord.whitelist.users")?.includes(userId);
    return getSetting("vscord.whitelist.isBlacklist") ? !listed : listed;
};
