/**
 * Register scope resolution.
 *
 * A teacher's existing register may have been created under the verified
 * school id, the personal workspace id, or older own-id variants
 * (`school_<uid>` / bare uid). Firestore rules allow the signed-in teacher
 * to read each of those own scopes, but not another school. Homepage,
 * Report and test entry must merge the own scopes instead of querying only
 * the currently resolved profile schoolId — otherwise an existing register
 * looks empty and the teacher is wrongly told to add the first class again.
 */
export function ownRegisterScopeIds(uid?: string | null, schoolId?: string | null): string[] {
  const scopes: string[] = [];
  const add = (value?: string | null) => {
    const clean = String(value || '').trim();
    if (clean && !scopes.includes(clean)) scopes.push(clean);
  };
  add(schoolId);
  if (uid) {
    add(`personal_${uid}`);
    add(`school_${uid}`);
    add(uid);
  }
  return scopes;
}

/** Merge records returned by several own-scope queries, de-duplicated by id. */
export function mergeRecordsById<T extends { id?: string }>(groups: T[][]): T[] {
  const byId = new Map<string, T>();
  const withoutId: T[] = [];
  for (const group of groups) {
    for (const record of group || []) {
      const id = String(record?.id || '').trim();
      if (!id) {
        withoutId.push(record);
      } else if (!byId.has(id)) {
        byId.set(id, record);
      }
    }
  }
  return [...byId.values(), ...withoutId];
}
