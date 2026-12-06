import React from 'react'
import { useLocation } from 'react-router-dom'

const contextQuickActions = {
  '/farmer': ['我要上架沃柑', '现在沃柑什么价格？', '如何申请绿色认证？'],
  '/farmer/products': ['怎么发布新产品？', '如何提高审核通过率？', '特级和一级怎么区分？'],
  '/farmer/orders': ['订单被取消了怎么办？', '怎么确认发货？', '买家不付款怎么处理？'],
  '/farmer/certification': ['有机认证需要什么材料？', '认证多久能通过？', '绿色食品和有机有什么区别？'],
  '/buyer': ['广西现在有什么特产？', '怎么发布采购需求？', '最新沃柑行情'],
  '/buyer/market': ['搜索有机认证沃柑', '怎么联系农民谈价格？', 'GAP认证是什么？'],
  '/buyer/dashboard': ['分析下月采购趋势', '哪些品类涨价了？', '推荐优质供应商'],
  default: ['平台怎么使用？', '怎么跟农民谈价格？', '跨境物流怎么选？'],
}

export default function AIQuickActions({ onSelect }) {
  const location = useLocation()

  const getQuickActions = () => {
    for (const [path, actions] of Object.entries(contextQuickActions)) {
      if (path !== 'default' && location.pathname.startsWith(path)) {
        return actions
      }
    }
    return contextQuickActions.default
  }

  const actions = getQuickActions()

  return (
    <div className="px-3 py-2 border-t border-gray-100 flex gap-2 flex-wrap">
      {actions.map((action, i) => (
        <button
          key={i}
          onClick={() => onSelect(action)}
          className="text-xs px-2 py-1 rounded-full border border-green-200 text-green-700 bg-green-50 hover:bg-green-100 transition-colors whitespace-nowrap"
        >
          {action}
        </button>
      ))}
    </div>
  )
}
