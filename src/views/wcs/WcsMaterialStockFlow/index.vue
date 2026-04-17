<template>
  <div>
    <x-card>
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="关键字">
                <a-input
                  v-model="queryParam.name"
                  allow-clear
                  placeholder="单号 / 任务号 / SKU / 物料编码 / 物料名称 / 库位编码 / 库位名称"
                />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="单号精确">
                <a-input v-model="queryParam.code" allow-clear placeholder="完整单号" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-button type="primary" @click="$refs.table.refresh(true)">查询</a-button>
              <a-button style="margin-left: 8px" @click="() => (queryParam = {})">重置</a-button>
            </a-col>
          </a-row>
        </a-form>
      </div>
    </x-card>
    <a-card :bordered="false" title="物料库存流水">
      <s-table
        ref="table"
        :columns="columns"
        :data="loadData"
        :rowKey="(record) => record.id"
        :pagination="{
          pageSizeOptions: ['10', '20', '50', '100', '200', '500'],
          showSizeChanger: true,
          pageSize: 20,
          showTotal: (total) => `共 ${total} 条`
        }"
      >
        <span slot="createdTime" slot-scope="text">
          {{ formatTime(text) }}
        </span>
        <span slot="quantity" slot-scope="text, record">
          {{ formatQuantityDisplay(text, record) }}
        </span>
      </s-table>
    </a-card>
  </div>
</template>

<script>
import { STable, XCard } from '@/components'
import { wcsMaterialStockFlowPage } from '@/api/modular/wcs/WcsMaterialStockFlow'
import { getWcsMaterialStockFlowTableColumns } from '@/views/wcs/wcsMaterialStockFlowTableColumns'

export default {
  components: {
    XCard,
    STable
  },

  data () {
    return {
      queryParam: {},
      columns: getWcsMaterialStockFlowTableColumns(),
      loadData: (parameter) => {
        return wcsMaterialStockFlowPage(Object.assign(parameter, this.queryParam)).then((res) => {
          const page = res && res.data
          if (!page) {
            return { rows: [], totalRows: 0, pageNo: parameter.pageNo || 1, totalPage: 0 }
          }
          return page
        })
      }
    }
  },

  methods: {
    formatTime (time) {
      if (!time) return '—'
      const d = new Date(time)
      if (Number.isNaN(d.getTime())) return ''
      return d.toLocaleString('zh-CN', { hour12: false })
    },

    formatQuantityDisplay (qty, record) {
      if (qty === null || qty === undefined || qty === '') return '—'
      const str = String(qty).trim()
      if (str === '') return '—'
      const prefix = record && record.flowType === '出库' ? '-' : ''
      return prefix + str
    }
  }
}
</script>

<style lang="less" scoped>
.table-page-search-wrapper {
  .ant-form-item {
    margin-bottom: 8px;
  }
}
</style>
