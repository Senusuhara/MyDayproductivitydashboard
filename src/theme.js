import { theme } from 'antd';

/** Build the Ant Design theme config for ConfigProvider. */
export const buildTheme = (isDark, primaryColor) => ({
  algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
  token: {
    colorPrimary: primaryColor,
    borderRadius: 10,
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif",
    colorBgLayout: isDark ? '#0b0d14' : '#f4f5fb',
  },
  components: {
    Layout: {
      siderBg: isDark ? '#11131c' : '#ffffff',
      headerBg: isDark ? '#11131c' : '#ffffff',
      headerHeight: 64,
      headerPadding: '0 20px',
    },
    Menu: {
      itemBg: 'transparent',
      itemBorderRadius: 8,
    },
    Card: {
      headerFontSize: 15,
    },
  },
});

export const CHART_COLORS = {
  primary: '#4f46e5',
  success: '#16a34a',
  warning: '#f59e0b',
  danger: '#ef4444',
  muted: '#94a3b8',
};
