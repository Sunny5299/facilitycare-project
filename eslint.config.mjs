
import js from "@eslint/js";
import globals from "globals";

export default [
    {
        ignores: [
            "node_modules/**",
            "playwright-report/**",
            "test-results/**"
        ]
    },
    {
        files: ["js/**/*.js"],

        ...js.configs.recommended,

        languageOptions: {
            ecmaVersion: "latest",
            globals: globals.browser
        },

        rules: {
            ...js.configs.recommended.rules,
            "no-unused-vars": "warn",
            "no-undef": "error",
            "no-console": "off",
            "eqeqeq": "warn",
            "prefer-const": "warn"
        }
    }
];
