import { axios } from '@/utils/request'

/** IWMS 库存健康度（低分=风险高） */
export function iwmsInventoryHealth (parameter) {
  return axios({
    url: '/IwmsIntelligence/InventoryHealth',
    method: 'get',
    params: parameter || {}
  })
}

/** Semantic Kernel 自然语言问数 */
export function iwmsNaturalLanguageQuery (data) {
  return axios({
    url: '/IwmsIntelligence/NaturalLanguageQuery',
    method: 'post',
    data: data || {}
  })
}

/** ML.NET 库位推荐重排（需先训练模型） */
export function iwmsRecommendPutawayMl (parameter) {
  return axios({
    url: '/IwmsIntelligence/RecommendPutawayMl',
    method: 'get',
    params: parameter || {}
  })
}
