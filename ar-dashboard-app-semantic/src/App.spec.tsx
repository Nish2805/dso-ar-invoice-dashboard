//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import type { VisualTheme } from "@microsoft/fabric-visuals-core";
import App from "@/App";
import { ThemeContext } from "@/hooks/theme.context";

// App.tsx renders chart components that read theme tokens via useThemeContext(),
// so the smoke test needs a ThemeContext.Provider — a minimal stub, since this
// test only checks that rendering doesn't throw, not visual correctness.
function TestRoot() {
    return (
        <ThemeContext.Provider value={{ isDark: false, toggleTheme: () => {}, theme: {} as VisualTheme }}>
            <App />
        </ThemeContext.Provider>
    );
}

describe("App", () => {
    it("renders without throwing", () => {
        expect(() => render(<TestRoot />)).not.toThrow();
    });

    it("mounts content into the document", () => {
        render(<TestRoot />);
        expect(document.body).not.toBeEmptyDOMElement();
    });
});
