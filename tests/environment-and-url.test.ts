import { describe, expect, it } from 'vitest';
import { getApiBaseUrl } from '../config/environment';
import { resolveImageUrl, withImageWidth } from '../utils/url';

describe('环境基址', () => {
  it('开发版与体验版共用同一台测试服务器（本项目不在本地跑后端）', () => {
    expect(getApiBaseUrl('development')).toBe('http://212.64.84.45:8080');
    expect(getApiBaseUrl('trial')).toBe('http://212.64.84.45:8080');
  });

  it('生产环境使用独立基址，与测试服务器隔离', () => {
    expect(getApiBaseUrl('production')).toBe('https://api.example.invalid');
  });

  it('相对媒体路径与当前环境基址拼接为可访问图片地址', () => {
    expect(resolveImageUrl('/api/v1/media/5001', 'http://localhost:8080')).toBe(
      'http://localhost:8080/api/v1/media/5001',
    );
  });

  it('环境基址带尾斜杠时不产生重复斜杠', () => {
    expect(resolveImageUrl('/api/v1/media/5001', 'https://api.example.invalid/')).toBe(
      'https://api.example.invalid/api/v1/media/5001',
    );
  });

  it('已是绝对地址的图片保持原样', () => {
    expect(resolveImageUrl('https://cdn.example.invalid/pic.png', 'http://localhost:8080')).toBe(
      'https://cdn.example.invalid/pic.png',
    );
  });

  it('缺省图片路径返回空串而不是拼出错误地址', () => {
    expect(resolveImageUrl(undefined, 'http://localhost:8080')).toBe('');
  });

  it('传入宽度时媒体地址追加 w 参数，后端据此返回缩略图', () => {
    expect(resolveImageUrl('/api/v1/media/5001', 'http://localhost:8080', 320)).toBe(
      'http://localhost:8080/api/v1/media/5001?w=320',
    );
  });

  it('只给媒体接口加尺寸参数，本地素材与外部地址保持原样', () => {
    expect(withImageWidth('http://localhost:8080/assets/photos/hero.jpg', 320)).toBe(
      'http://localhost:8080/assets/photos/hero.jpg',
    );
    expect(withImageWidth('https://cdn.example.invalid/pic.png', 320)).toBe(
      'https://cdn.example.invalid/pic.png',
    );
  });

  it('地址已带查询串时用 & 追加，不破坏原有参数', () => {
    expect(withImageWidth('http://localhost:8080/api/v1/media/5001?v=2', 320)).toBe(
      'http://localhost:8080/api/v1/media/5001?v=2&w=320',
    );
  });
});
