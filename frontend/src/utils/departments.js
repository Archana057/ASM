const DEPARTMENT_ALIASES = {
    cse: ['computer science', 'computer science engineering', 'computer science and engineering', 'cs', 'c.s.e'],
    ece: ['electronics and communication', 'electronics and communication engineering', 'ec'],
    eee: ['electrical and electronics', 'electrical and electronics engineering', 'electrical'],
    mech: ['mechanical', 'mechanical engineering'],
    civil: ['civil engineering'],
    it: ['information technology', 'information tech'],
    aids: ['artificial intelligence and data science', 'ai and data science'],
    aiml: ['artificial intelligence and machine learning', 'ai and ml'],
    csm: ['computer science and mathematics'],
    ncse: ['networking cse', 'network cse']
};

export const normalizeDepartmentKey = (value) =>
    String(value || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');

export const sanitizeDepartmentList = (list) => {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const result = [];

    list.forEach((item) => {
        const value = String(item || '').trim();
        const key = normalizeDepartmentKey(value);
        if (!value || seen.has(key)) return;
        seen.add(key);
        result.push(value);
    });

    return result;
};

const getAliasKeyMap = () => {
    const map = new Map();
    Object.entries(DEPARTMENT_ALIASES).forEach(([canonical, aliases]) => {
        map.set(normalizeDepartmentKey(canonical), canonical.toUpperCase());
        aliases.forEach((alias) => map.set(normalizeDepartmentKey(alias), canonical.toUpperCase()));
    });
    return map;
};

const aliasKeyMap = getAliasKeyMap();

export const toCanonicalDepartment = (value, catalog = []) => {
    const raw = String(value || '').trim();
    if (!raw) return '';

    const catalogList = sanitizeDepartmentList(catalog);
    const key = normalizeDepartmentKey(raw);

    const directCatalogMatch = catalogList.find((dep) => normalizeDepartmentKey(dep) === key);
    if (directCatalogMatch) return directCatalogMatch;

    const aliasCanonical = aliasKeyMap.get(key);
    if (!aliasCanonical) return raw;

    const catalogAliasMatch = catalogList.find((dep) => {
        const depKey = normalizeDepartmentKey(dep);
        return depKey === normalizeDepartmentKey(aliasCanonical) || aliasKeyMap.get(depKey) === aliasCanonical;
    });

    return catalogAliasMatch || aliasCanonical;
};

export const isSameDepartment = (left, right, catalog = []) =>
    normalizeDepartmentKey(toCanonicalDepartment(left, catalog)) ===
    normalizeDepartmentKey(toCanonicalDepartment(right, catalog));

