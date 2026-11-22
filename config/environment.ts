export type Environment = 'development' | 'trial' | 'production';

export interface EnvironmentConfig {
  baseUrl: string;
}

interface WxAccountInfoAccessor {
  getAccountInfoSync?: () => { miniProgram?: { envVersion?: string } };
}

/**
 * 三套环境基址集中在此模块。trial / production 为占位域名，
 * 上线前由部署者替换为已配置合法域名的真实地址。
 */
export const ENVIRONMENTS: Record<Environment, EnvironmentConfig> = {
  // 开发版 / 预览 / 真机调试：本项目不在本地运行后端（电脑关闭也要可用），
  // 因此开发环境同样指向线上服务器；需要连本地后端时再临时改回 http://localhost:8080
  development: { baseUrl: 'http://212.64.84.45:8080' },
  // 体验版：腾讯云试用机，HTTP + 公网 IP，仅在真机「打开调试」时可用
  trial: { baseUrl: 'http://212.64.84.45:8080' },
  production: { baseUrl: 'https://api.example.invalid' },
};

/**
 * 单一环境开关。设置后优先于微信运行环境；
 * 留空时按微信版本自动选择：开发版 / 体验版 / 正式版。
 */
const ENVIRONMENT_OVERRIDE: Environment | undefined = undefined;

function wxAccountInfo(): WxAccountInfoAccessor | undefined {
  return typeof wx === 'undefined' ? undefined : (wx as unknown as WxAccountInfoAccessor);
}

export function getCurrentEnvironment(): Environment {
  if (ENVIRONMENT_OVERRIDE) {
    return ENVIRONMENT_OVERRIDE;
  }

  const envVersion = wxAccountInfo()?.getAccountInfoSync?.().miniProgram?.envVersion;
  if (envVersion === 'trial') {
    return 'trial';
  }
  if (envVersion === 'release') {
    return 'production';
  }
  return 'development';
}

export function getApiBaseUrl(environment: Environment = getCurrentEnvironment()): string {
  return ENVIRONMENTS[environment].baseUrl;
}
