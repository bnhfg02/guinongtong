'use strict';

const OpenAI = require('openai');

/**
 * 豆包（火山引擎 Ark）AI 客户端
 * 使用 OpenAI 兼容接口：https://ark.cn-beijing.volces.com/api/v3
 */
const client = new OpenAI({
  apiKey: process.env.ARK_API_KEY || 'your_ark_api_key_here',
  baseURL: 'https://ark.cn-beijing.volces.com/api/v3',
});

/**
 * 当前使用的模型 ID（豆包端点 endpoint-id）
 */
const MODEL_ID = process.env.ARK_MODEL_ID || 'ep-your-endpoint-id';

module.exports = { client, MODEL_ID };
