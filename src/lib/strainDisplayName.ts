/** Shorten only the trailing supplier lab code for website display.
 * Keep the registered nomenclature in the source record unchanged.
 */
export function strainDisplayName(nomenclature: string): string {
  return nomenclature.replace(/(?:[ \t]*\/)?[ \t]*Smoc[ \t]*$/i, '');
}
