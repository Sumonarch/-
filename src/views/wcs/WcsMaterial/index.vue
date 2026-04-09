<template>
  <div>
    <x-card >
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="物料名称">
                <a-input v-model="queryParam.name" allow-clear placeholder="请输入物料名称" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="物料编码">
                <a-input v-model="queryParam.code" allow-clear placeholder="请输入物料编码" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-button type="primary" @click="$refs.table.refresh(true)">查询</a-button>
              <a-button style="margin-left: 8px" @click="() => queryParam = {}">重置</a-button>
            </a-col>
          </a-row>
        </a-form>
      </div>
    </x-card>
    <a-card :bordered="false">
      <s-table ref="table" :columns="columns" :data="loadData" :alert="options.alert" :rowKey="(record) => record.id"
        :rowSelection="options.rowSelection"
        :pagination="{
          pageSizeOptions: ['10', '50', '100', '200', '500'], 
          showSizeChanger: true, 
          pageSize: 10, 
          showTotal: (total) => `共 ${total} 条` 
        }"
      >
        <template slot="materialCode" slot-scope="text, record">
          <a @click="openMaterialDetail(record)">{{ text }}</a>
        </template>
        <template slot="operator" >
          <a-button @click="handleAdd" icon="plus" type="primary">新增</a-button>
          <a-button @click="handleImport" icon="upload" type="primary" style="margin-left: 10px">导入</a-button>
          <a-button 
            type="primary" 
            icon="download" 
            @click="handleExport"
            title="导出当前查询条件下的所有数据（请先点击查询筛选数据）"
            style="margin-left: 10px"
          >
            导出全部
          </a-button>
          <a-button @click="handleExportSelected" icon="download" type="primary" style="margin-left: 10px"
            :disabled="selectedRowKeys.length === 0">
            选择导出
          </a-button>
          <a-button style="margin-left: 10px" type="danger" :disabled="selectedRowKeys.length < 1"
             @click="batchDelete">
            <a-icon type="delete" />批量删除
          </a-button>
        </template>
        <span slot="action" slot-scope="text, record">
          <a  @click="$refs.editForm.edit(record)">编辑</a>
          <a-divider type="vertical"  />
          <a-popconfirm  placement="topRight" title="确认删除？"
            @confirm="() => singleDelete(record)">
            <a>删除</a>
          </a-popconfirm>
        </span>
      </s-table>
      <import-form ref="importForm" @ok="handleOk" />
      <edit-form ref="editForm" @ok="handleOk" />
      <stock-flow-modal ref="stockFlowModal" />

      <a-drawer
        :title="materialDetailTitle"
        placement="right"
        :width="materialDetailDrawerWidth"
        :visible="materialDetailVisible"
        :destroyOnClose="true"
        wrapClassName="wcs-material-detail-drawer"
        :bodyStyle="{ paddingTop: '8px' }"
        @close="closeMaterialDetail"
      >
        <a-descriptions bordered :column="2" size="small" style="margin-bottom: 12px;">
          <a-descriptions-item label="物料编码">{{ materialDetailRecord.materialCode || '—' }}</a-descriptions-item>
          <a-descriptions-item label="物料名称">{{ materialDetailRecord.materialName || '—' }}</a-descriptions-item>
          <a-descriptions-item label="规格">{{ materialDetailRecord.specification || '—' }}</a-descriptions-item>
          <a-descriptions-item label="单位">{{ materialDetailRecord.unit || '—' }}</a-descriptions-item>
          <a-descriptions-item label="描述" :span="2">{{ materialDetailRecord.description || '—' }}</a-descriptions-item>
          <a-descriptions-item label="备注" :span="2">{{ materialDetailRecord.remark || '—' }}</a-descriptions-item>
        </a-descriptions>

        <a-tabs v-model="materialDetailTab">
          <a-tab-pane key="inventory" tab="库存明细">
            <s-table
              v-if="materialDetailVisible && detailMaterialId"
              ref="detailInventoryTable"
              :columns="detailInventoryColumns"
              :data="loadDetailInventoryData"
              :rowKey="(record) => record.id"
              :pagination="{
                pageSizeOptions: ['10', '50', '100', '200'],
                showSizeChanger: true,
                pageSize: 10,
                showTotal: (total) => `共 ${total} 条`
              }"
            />
          </a-tab-pane>

          <a-tab-pane key="flow" tab="库存流水">
            <s-table
              v-if="materialDetailVisible && detailMaterialId && materialDetailTab === 'flow'"
              ref="detailFlowTable"
              :columns="detailFlowColumns"
              :data="loadDetailFlowData"
              :rowKey="(record) => record.id"
              :scroll="{ x: 2200 }"
              :pagination="{
                pageSizeOptions: ['10', '50', '100', '200'],
                showSizeChanger: true,
                pageSize: 10,
                showTotal: (total) => `共 ${total} 条`
              }"
            >
              <span slot="flowType" slot-scope="text">
                <a-tag :color="text === '入库' ? 'green' : 'orange'">{{ text || '—' }}</a-tag>
              </span>
              <span slot="flowStatus" slot-scope="text">
                <a-tag :color="flowStatusColor(text)">{{ text || '—' }}</a-tag>
              </span>
              <span slot="bizOperation" slot-scope="text">
                <a-tag :color="bizOperationColor(text)">{{ text || '—' }}</a-tag>
              </span>
              <span slot="location" slot-scope="text, record">
                {{ formatLocation(record) }}
              </span>
              <span slot="createdTime" slot-scope="text">
                {{ formatFlowTime(text) }}
              </span>
              <span slot="quantity" slot-scope="text, record">
                {{ formatFlowQuantity(text, record) }}
              </span>
            </s-table>
          </a-tab-pane>
        </a-tabs>
      </a-drawer>
    </a-card>
  </div>
</template>

<script>
  import { STable, XCard, XDown } from '@/components'
  import { wcsMaterialPage, wcsMaterialDelete, wcsMaterialExport, wcsMaterialExportSelected } from '@/api/modular/wcs/WcsMaterial'
  import { wcsInventoryPage } from '@/api/modular/wcs/WcsInventory'
  import { wcsMaterialStockFlowPage } from '@/api/modular/wcs/WcsMaterialStockFlow'
  import importForm from './importForm'
  import editForm from './editForm'
  import stockFlowModal from './stockFlowModal'

  export default {
    components: {
      XDown,
      XCard,
      STable,
      importForm,
      editForm,
      stockFlowModal
    },

    data() {
      return {
        hasSearched: false,
        queryParam: {},
        columns: [
          {
            title: '物料编码',
            dataIndex: 'materialCode',
            scopedSlots: { customRender: 'materialCode' }
          },
          {
            title: '物料名称',
            dataIndex: 'materialName'
          },
          {
            title: '规格',
            dataIndex: 'specification'
          },
          {
            title: '单位',
            dataIndex: 'unit'
          },
          {
            title: '备注',
            dataIndex: 'remark'
          },
        ],
        loadData: parameter => {
          return wcsMaterialPage(Object.assign(parameter, this.queryParam)).then((res) => {
            
            return res.data
          })
        },
        selectedRowKeys: [],
        selectedRows: [],
        materialDetailVisible: false,
        detailMaterialId: null,
        materialDetailTab: 'inventory',
        materialDetailRecord: {},
        detailInventoryColumns: [
          { title: '物料编码', dataIndex: 'materialCode', width: 110 },
          { title: '物料名称', dataIndex: 'materialName', ellipsis: true },
          { title: '规格', dataIndex: 'specification' },
          { title: '单位', dataIndex: 'unit', width: 72 },
          { title: '库位编码', dataIndex: 'locationCode' },
          { title: '库位名称', dataIndex: 'locationName' },
          { title: '库区', dataIndex: 'area' },
          { title: '库存数量', dataIndex: 'quantity', width: 100 },
          { title: '状态', dataIndex: 'status', width: 88 },
          { title: '更新时间', dataIndex: 'updatedTime', width: 168 }
        ],
        detailFlowColumns: [
          { title: '时间', dataIndex: 'createdTime', width: 170, scopedSlots: { customRender: 'createdTime' } },
          { title: '任务号', dataIndex: 'taskId', width: 140, ellipsis: true },
          { title: '任务类型', dataIndex: 'taskType', width: 88 },
          { title: '方向', dataIndex: 'flowType', width: 80, scopedSlots: { customRender: 'flowType' } },
          { title: '物理动作', dataIndex: 'operType', width: 88 },
          { title: '状态', dataIndex: 'flowStatus', width: 90, scopedSlots: { customRender: 'flowStatus' } },
          { title: '业务', dataIndex: 'bizCategory', width: 110 },
          { title: '动作', dataIndex: 'bizOperation', width: 90, scopedSlots: { customRender: 'bizOperation' } },
          { title: '单号', dataIndex: 'orderNo', width: 180 },
          { title: 'SKU', dataIndex: 'sku', width: 120 },
          { title: '库位类型', dataIndex: 'locationTypeCode', width: 96 },
          { title: '库位', key: 'location', width: 180, scopedSlots: { customRender: 'location' } },
          { title: '数量', dataIndex: 'quantity', width: 100, scopedSlots: { customRender: 'quantity' } },
          { title: '单位', dataIndex: 'unit', width: 70 },
          { title: '批次', dataIndex: 'batchNo', width: 120 },
          { title: '条码', dataIndex: 'barcode', width: 120 },
          { title: '设备', dataIndex: 'deviceId', width: 100, ellipsis: true },
          { title: '操作人', dataIndex: 'operatorName', width: 100 },
          { title: '备注', dataIndex: 'remark', ellipsis: true }
        ],
        options: {
          alert: { show: true, clear: () => { this.selectedRowKeys = [] } },
          rowSelection: {
            selectedRowKeys: this.selectedRowKeys,
            onChange: this.onSelectChange
          }
        }
      }
    },

    computed: {
      materialDetailTitle () {
        const code = this.materialDetailRecord.materialCode || this.materialDetailRecord.materialName || '—'
        return `物料详情 — ${code}`
      },
      materialDetailDrawerWidth () {
        if (typeof window !== 'undefined' && window.innerWidth < 768) return '100%'
        if (typeof window !== 'undefined' && window.innerWidth < 1200) return '92%'
        return '1200px'
      }
    },

    created() {
      if (true) {
        this.columns.push({
          title: '操作',
          width: '220px',
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' }
        })
      }
    },

    methods: {
      handleAdd() {
        this.$refs.editForm.add()
      },

      handleImport() {
        this.$refs.importForm.show()
      },

      async openMaterialDetail (record) {
        if (!record || !record.id) {
          this.$message.warning('无法打开：缺少物料信息')
          return
        }
        this.detailMaterialId = record.id
        this.materialDetailVisible = true
        this.materialDetailTab = 'inventory'
        this.materialDetailRecord = {
          materialCode: record.materialCode,
          materialName: record.materialName,
          specification: record.specification,
          unit: record.unit,
          description: record.description,
          remark: record.remark
        }
      },

      closeMaterialDetail () {
        this.materialDetailVisible = false
        this.detailMaterialId = null
        this.materialDetailTab = 'inventory'
        this.materialDetailRecord = {}
      },

      loadDetailInventoryData (parameter) {
        if (!this.detailMaterialId) {
          return Promise.resolve({ totalRows: 0, pageNo: 1, rows: [] })
        }
        return wcsInventoryPage(Object.assign({}, parameter, { materialId: this.detailMaterialId })).then((res) => res.data)
      },

      loadDetailFlowData (parameter) {
        if (!this.detailMaterialId) {
          return Promise.resolve({ totalRows: 0, pageNo: 1, rows: [] })
        }
        return wcsMaterialStockFlowPage(
          Object.assign({}, parameter, { id: this.detailMaterialId })
        ).then((res) => {
          const page = res && res.data
          if (!page) {
            return { rows: [], totalRows: 0, pageNo: parameter.pageNo || 1, totalPage: 0 }
          }
          return page
        })
      },

      formatFlowTime (time) {
        if (!time) return '—'
        const d = new Date(time)
        if (Number.isNaN(d.getTime())) return ''
        return d.toLocaleString('zh-CN', { hour12: false })
      },

      formatFlowQuantity (qty, record) {
        if (qty === null || qty === undefined || qty === '') return '—'
        const str = String(qty).trim()
        if (str === '') return '—'
        const prefix = record && record.flowType === '出库' ? '-' : '+'
        return prefix + str
      },
      flowStatusColor (status) {
        if (!status) return 'default'
        const s = String(status).trim().toUpperCase()
        if (s === 'SUCCESS') return 'green'
        if (s === 'DOING') return 'blue'
        if (s === 'FAIL') return 'red'
        return 'default'
      },
      bizOperationColor (op) {
        if (!op) return 'default'
        const s = String(op).trim()
        if (s === '审核') return 'blue'
        if (s === '反审核') return 'orange'
        return 'default'
      },
      formatLocation (record) {
        if (!record) return '—'
        const code = record.locationCode || ''
        const name = record.locationName || ''
        if (code && name) return `${code} / ${name}`
        return code || name || '—'
      },

      async handleExport() {
          this.confirmLoading = true
          const response = await wcsMaterialExport(this.queryParam)
          
          this.downloadFile(response, `物料数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
      },

      async handleExportSelected() {
        if (this.selectedRowKeys.length === 0) {
          this.$message.warning('请先选择要导出的数据')
          return
        }
        this.confirmLoading = true
        const paramIds = this.selectedRowKeys.map(d => ({ id: d }))
        const response = await wcsMaterialExportSelected(paramIds)
        this.downloadFile(response, `物料数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
      },

      downloadFile(response, fileName) {
        const blob = new Blob([response.data], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = fileName
        link.click()
        URL.revokeObjectURL(url)
        this.confirmLoading = false
        this.$message.success('导出成功')
      },

      singleDelete(record) {
        const param = [{ 'id': record.id }]
        this.wcsMaterialDelete(param)
      },

      batchDelete() {
        const paramIds = this.selectedRowKeys.map((d) => {
          return { 'id': d }
        })
        this.wcsMaterialDelete(paramIds)
      },

      wcsMaterialDelete(param) {
        wcsMaterialDelete(param).then((res) => {
          if (res.success) {
            this.$message.success('删除成功')
            this.$refs.table.clearRefreshSelected()
          } else {
            this.$message.error('删除失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('删除错误：' + err.message)
        })
      },

      handleOk() {
        this.$refs.table.refresh()
      },
      onSelectChange(selectedRowKeys, selectedRows) {
        this.selectedRowKeys = selectedRowKeys
        this.selectedRows = selectedRows
      }
    }

  }
</script>

<style lang="less">
  .table-operator {
    margin-bottom: 18px;
  }

  button {
    margin-right: 8px;
  }

  .wcs-material-detail-drawer .ant-drawer-body {
    padding-bottom: 24px;
  }
</style>
