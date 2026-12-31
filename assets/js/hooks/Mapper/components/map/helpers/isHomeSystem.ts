// `home_system` is a map setting: one system name, or several separated by commas.
export const isHomeSystem = (homeSystem: string | undefined, solarSystemName: string | undefined | null): boolean => {
  if (!homeSystem || !solarSystemName) {
    return false;
  }

  const name = solarSystemName.toLowerCase();
  return homeSystem.split(',').some(x => x.trim().toLowerCase() === name);
};
