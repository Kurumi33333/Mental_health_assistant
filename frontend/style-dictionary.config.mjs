import StyleDictionary from 'style-dictionary';

const MODE_PREFIXES = ['shared', 'light'];

const toCssVarName = (path) => {
  const [first, ...rest] = path;
  const normalizedPath = MODE_PREFIXES.includes(first) ? rest : path;
  return `--${normalizedPath.join('-')}`;
};

StyleDictionary.registerFormat({
  name: 'mental-health/css-modes',
  format: ({ dictionary }) => {
    const getBlock = (mode, selector) => {
      const tokens = dictionary.allTokens.filter((token) => token.path[0] === mode);
      if (tokens.length === 0) {
        return null;
      }
      const lines = tokens.map((token) => `  ${toCssVarName(token.path)}: ${token.value};`);
      return `${selector} {\n${lines.join('\n')}\n}`;
    };

    const legacyAliasBlock = [
      ':root {',
      '  --background: var(--semantic-background);',
      '  --foreground: var(--semantic-foreground);',
      '  --card: var(--semantic-card);',
      '  --card-foreground: var(--semantic-card-foreground);',
      '  --popover: var(--semantic-popover);',
      '  --popover-foreground: var(--semantic-popover-foreground);',
      '  --primary: var(--semantic-primary);',
      '  --primary-foreground: var(--semantic-primary-foreground);',
      '  --secondary: var(--semantic-secondary);',
      '  --secondary-foreground: var(--semantic-secondary-foreground);',
      '  --muted: var(--semantic-muted);',
      '  --muted-foreground: var(--semantic-muted-foreground);',
      '  --accent: var(--semantic-accent);',
      '  --accent-foreground: var(--semantic-accent-foreground);',
      '  --destructive: var(--semantic-destructive);',
      '  --destructive-foreground: var(--semantic-destructive-foreground);',
      '  --border: var(--semantic-border);',
      '  --input: var(--semantic-input);',
      '  --ring: var(--semantic-ring);',
      '  --bg-primary: var(--chat-bg-primary);',
      '  --bg-hover: var(--surface-bg-hover);',
      '  --bg: var(--surface-bg);',
      '  --bg-surface: var(--chat-bg-surface);',
      '  --bg-elevated: var(--chat-bg-elevated);',
      '  --radius: var(--radius-base);',
      '  --brand-primary: var(--chat-brand-primary);',
      '  --brand-subtle: var(--chat-brand-subtle);',
      '  --accent-brand: var(--chat-brand-primary);',
      '  --send-bg: #7FBE9F;',
      '  --accent-hover: var(--palette-accent-brand-hover);',
      '  --accent-data: var(--chat-brand-primary);',
      '  --accent-brand-hover: var(--palette-accent-brand-hover);',
      '  --border-default: var(--chat-border-default);',
      '  --border-subtle: var(--chat-border-default);',
      '  --severity-high: var(--design-colors-crisis-high);',
      '  --severity-mid: var(--design-colors-crisis-mid);',
      '  --severity-low: var(--design-colors-crisis-low);',
      '  --severity-high-ink: var(--design-colors-crisis-high-ink);',
      '  --severity-mid-ink: var(--design-colors-crisis-mid-ink);',
      '  --severity-low-ink: var(--design-colors-crisis-low-ink);',
      '  --accent-positive: var(--design-colors-positive-bright);',
      '  --accent-positive-ink: var(--design-colors-positive-bright-ink);',
      '  --msg-user-bg: var(--chat-msg-user-bg);',
      '  --msg-user-text: var(--text-primary);',
      '  --msg-ai-bg: var(--bg-surface);',
      '  --msg-ai-text: var(--text-primary);',
      '  --input-bg: var(--bg-surface);',
      '  --input-border: var(--border-default);',
      '  --sidebar-bg: var(--bg-elevated);',
      '  --sidebar-active: var(--chat-sidebar-active);',
      '  --duration-fast: var(--motion-duration-fast);',
      '  --duration-normal: var(--motion-duration-normal);',
      '  --duration-slow: var(--motion-duration-slow);',
      '  --ease-out: var(--motion-easing-out);',
      '  --ease-spring: var(--motion-easing-spring);',
      '  --font-size-body: var(--typography-size-body);',
      '  --font-size-body-sm: var(--typography-size-body-sm);',
      '  --font-size-meta: var(--typography-size-meta);',
      '  --font-size-button-md: var(--typography-size-button-md);',
      '  --font-size-button-sm: var(--typography-size-button-sm);',
      '  --font-size-toast-title: var(--typography-size-toast-title);',
      '  --font-size-toast-body: var(--typography-size-toast-body);',
      '  --font-size-chat-message: var(--typography-size-chat-message);',
      '  --font-size-chat-bubble: var(--typography-size-chat-bubble);',
      '  --font-size-chat-time: var(--typography-size-chat-time);',
      '  --font-size-title-page: var(--typography-size-title-page);',
      '  --font-size-title-section: var(--typography-size-title-section);',
      '  --font-size-title-card: var(--typography-size-title-card);',
      '  --font-size-display-metric: var(--typography-size-display-metric);',
      '  --font-size-display-metric-sm: var(--typography-size-display-metric-sm);',
      '  --font-size-display-score: var(--typography-size-display-score);',
      '  --font-size-display-hero: var(--typography-size-display-hero);',
      '  --font-size-display-step: var(--typography-size-display-step);',
      '  --font-size-display-step-body: var(--typography-size-display-step-body);',
      '  --font-size-icon-sm: var(--typography-size-icon-sm);',
      '  --font-size-icon-md: var(--typography-size-icon-md);',
      '  --font-size-icon-lg: var(--typography-size-icon-lg);',
      '  --line-height-body: var(--typography-line-height-body);',
      '  --line-height-chat-message: var(--typography-line-height-chat-message);',
      '  --line-height-title-page: var(--typography-line-height-title-page);',
      '  --line-height-title-section: var(--typography-line-height-title-section);',
      '  --line-height-title-card: var(--typography-line-height-title-card);',
      '  --line-height-display-metric: var(--typography-line-height-display-metric);',
      '  --line-height-display-metric-sm: var(--typography-line-height-display-metric-sm);',
      '  --line-height-display-score: var(--typography-line-height-display-score);',
      '  --line-height-display-hero: var(--typography-line-height-display-hero);',
      '  --line-height-display-step: var(--typography-line-height-display-step);',
      '  --line-height-display-step-body: var(--typography-line-height-display-step-body);',
      '  --line-height-icon: var(--typography-line-height-icon);',
      '}',
    ].join('\n');

    return [
      '/* Auto-generated by Style Dictionary. Do not edit manually. */',
      getBlock('shared', ':root'),
      getBlock('light', ':root'),
      legacyAliasBlock,
    ].filter(Boolean).join('\n\n');
  },
});

StyleDictionary.registerFormat({
  name: 'mental-health/ts-flat-map',
  format: ({ dictionary }) => {
    const grouped = {
      shared: {},
      light: {},
    };

    for (const token of dictionary.allTokens) {
      const [mode] = token.path;
      if (!MODE_PREFIXES.includes(mode)) {
        continue;
      }
      if (!grouped[mode]) {
        grouped[mode] = {};
      }
      const key = token.path.slice(1).join('-');
      grouped[mode][key] = token.value;
    }

    return `/* Auto-generated by Style Dictionary. Do not edit manually. */\n\nexport const TOKENS = ${JSON.stringify(grouped, null, 2)} as const;\n\nexport type TokenMode = keyof typeof TOKENS;\nexport type SharedTokenName = keyof typeof TOKENS.shared;\nexport type LightTokenName = keyof typeof TOKENS.light;\n`;
  },
});

export default {
  source: ['tokens/tokens.json'],
  platforms: {
    css: {
      transformGroup: 'css',
      buildPath: 'src/generated/',
      files: [
        {
          destination: 'tokens.css',
          format: 'mental-health/css-modes',
        },
      ],
    },
    ts: {
      transformGroup: 'js',
      buildPath: 'src/generated/',
      files: [
        {
          destination: 'tokens.ts',
          format: 'mental-health/ts-flat-map',
        },
      ],
    },
  },
};
