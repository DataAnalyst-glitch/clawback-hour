// The empty Web Shell (foundation R13.1): one main landmark and one h1 with the product name.
// The product name is a brand constant, not a translated string.
export const PRODUCT_NAME = 'Clawback Hour';

export function App() {
  return (
    <main>
      <h1>{PRODUCT_NAME}</h1>
    </main>
  );
}
