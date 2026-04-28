<template>
  <div>
    <x-card>
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="退货单号">
                <a-input v-model="queryParam.returnOrderNo" allow-clear placeholder="请输入退货单号" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="出库单号">
                <a-input v-model="queryParam.outboundOrderNo" allow-clear placeholder="请输入出库单号" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="状态">
                <a-select v-model="queryParam.status" allow-clear placeholder="请选择状态" style="width: 100%">
                  <a-select-option value="待审核">待审核</a-select-option>
                  <a-select-option value="已审核">已审核</a-select-option>
                  <a-select-option value="已完成">已完成</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="48" style="margin-top: 16px;">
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
          pageSizeOptions: ['10', '20', '50', '100', '200', '500'],
          showSizeChanger: true,
          pageSize: 20,
          showTotal: (total) => `共 ${total} 条`
        }"
      >
        <span slot="returnOrderNoLink" slot-scope="text, record">
          <a @click="showDetail(record)">{{ text }}</a>
        </span>
        <template slot="operator">
          <a-button @click="handleAdd" icon="plus" type="primary">新增</a-button>
          <a-button style="margin-left: 10px" type="danger" :disabled="selectedRowKeys.length < 1" @click="batchDelete">
            <a-icon type="delete" />批量删除
          </a-button>
        </template>
        <span slot="status" slot-scope="text">
          <a-tag :color="getStatusColor(text)">{{ text }}</a-tag>
        </span>
        <span slot="action" slot-scope="text, record">
          <a-dropdown>
            <a class="ant-dropdown-link">
              更多 <a-icon type="down" />
            </a>
            <a-menu slot="overlay">
              <a-menu-item>
                <a @click="$refs.editForm.edit(record)">编辑</a>
              </a-menu-item>
              <a-menu-item v-if="record.status === '待审核'">
                <a-popconfirm placement="topRight" title="确认审核？" @confirm="() => audit(record)">
                  <a>审核</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="record.status === '已审核'">
                <a-popconfirm placement="topRight" title="确认完成退货？" @confirm="() => complete(record)">
                  <a>完成退货</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item>
                <a-popconfirm placement="topRight" title="确认删除？" @confirm="() => singleDelete(record)">
                  <a>删除</a>
                </a-popconfirm>
              </a-menu-item>
            </a-menu>
          </a-dropdown>
        </span>
      </s-table>
      <edit-form ref="editForm" @ok="handleOk" />
      <!-- 明细抽屉 -->
      <a-drawer
        title="退货单详情"
        placement="right"
        width="min(90vw, 1180px)"
        :visible="detailVisible"
        :destroyOnClose="true"
        @close="detailVisible = false"
      >
        <a-spin :spinning="detailLoading">
          <div v-if="currentRecord">
            <a-descriptions title="退货单信息" bordered :column="2" size="small">
              <a-descriptions-item label="退货单号">{{ currentRecord.returnOrderNo }}</a-descriptions-item>
              <a-descriptions-item label="出库单号">{{ currentRecord.outboundOrderNo || '无' }}</a-descriptions-item>
              <a-descriptions-item label="退货类型">{{ currentRecord.returnType || '无' }}</a-descriptions-item>
              <a-descriptions-item label="退货日期">{{ currentRecord.returnDate || '无' }}</a-descriptions-item>
              <a-descriptions-item label="状态">
                <a-tag :color="getStatusColor(currentRecord.status)">{{ currentRecord.status }}</a-tag>
              </a-descriptions-item>
              <a-descriptions-item label="退货人">{{ currentRecord.returnUserName || '无' }}</a-descriptions-item>
              <a-descriptions-item label="总数量">{{ currentRecord.totalQuantity || 0 }}</a-descriptions-item>
              <a-descriptions-item label="创建时间">{{ currentRecord.createdTime || '无' }}</a-descriptions-item>
              <a-descriptions-item label="退货原因" :span="2">{{ currentRecord.returnReason || '无' }}</a-descriptions-item>
              <a-descriptions-item label="备注" :span="2">{{ currentRecord.remark || '无' }}</a-descriptions-item>
            </a-descriptions>
            <a-divider>明细列表</a-divider>
            <a-table
              size="small"
              :columns="detailColumns"
              :data-source="currentRecord.details || []"
              rowKey="id"
              :pagination="false"
            />
          </div>
        </a-spin>
      </a-drawer>
    </a-card>
  </div>
</template>

<script>
import { STable, XCard } from '@/components'
import {
  wcsReturnOrderPage,
  wcsReturnOrderDelete,
  wcsReturnOrderGetById,
  wcsReturnOrderAudit,
  wcsReturnOrderComplete
} from '@/api/modular/wcs/WcsReturnOrder'
import editForm from './editForm.vue'

export default {
  components: {
    XCard,
    STable,
    editForm
  },

  data() {
    return {
      hasSearched: false,
      queryParam: {},
      columns: [
        {
          title: '退货单号',
          dataIndex: 'returnOrderNo',
          scopedSlots: { customRender: 'returnOrderNoLink' }
        },
        {
          title: '出库单号',
          dataIndex: 'outboundOrderNo'
        },
        {
          title: '退货类型',
          dataIndex: 'returnType'
        },
        {
          title: '退货日期',
          dataIndex: 'returnDate'
        },
        {
          title: '状态',
          dataIndex: 'status',
          scopedSlots: { customRender: 'status' }
        },
        {
          title: '退货人',
          dataIndex: 'returnUserName'
        },
        {
          title: '总数量',
          dataIndex: 'totalQuantity'
        },
        {
          title: '创建时间',
          dataIndex: 'createdTime'
        },
        {
          title: '操作',
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' },
          width: 180
        }
      ],
      detailColumns: [
        {
          title: '物料编码',
          dataIndex: 'materialCode',
          width: 140
        },
        {
          title: '物料名称',
          dataIndex: 'materialName',
          width: 200
        },
        {
          title: '规格',
          dataIndex: 'specification',
          width: 140
        },
        {
          title: '单位',
          dataIndex: 'unit',
          width: 80
        },
        {
          title: '数量',
          dataIndex: 'quantity',
          width: 100,
          align: 'right'
        },
        {
          title: '库位编码',
          dataIndex: 'locationCode',
          width: 140
        },
        {
          title: '批次号',
          dataIndex: 'batchNo',
          width: 140
        },
        {
          title: '备注',
          dataIndex: 'remark'
        }
      ],
      loadData(parameter) {
        return wcsReturnOrderPage(Object.assign(parameter, this.queryParam))
      },
      selectedRowKeys: [],
      selectedRows: [],
      options: {
        alert: { show: true, clear: () => { this.selectedRowKeys = [] } },
        rowSelection: {
          selectedRowKeys: this.selectedRowKeys,
          onChange: this.onSelectChange
        }
      },
      detailVisible: false,
      detailLoading: false,
      currentRecord: null
    }
  },

  methods: {
    getStatusColor(status) {
      if (status === '已审核') return 'green'
      if (status === '已完成') return 'purple'
      return 'red'
    },
    handleAdd() {
      this.$refs.editForm.add()
    },
    handleOk() {
      this.$refs.table.refresh()
    },
    onSelectChange(selectedRowKeys, selectedRows) {
      this.selectedRowKeys = selectedRowKeys
      this.selectedRows = selectedRows
    },
    singleDelete(record) {
      const param = [{ 'id': record.id }]
      this.wcsReturnOrderDelete(param)
    },
    batchDelete() {
      const paramIds = this.selectedRowKeys.map((d) => {
        return { 'id': d }
      })
      this.wcsReturnOrderDelete(paramIds)
    },
    wcsReturnOrderDelete(param) {
      wcsReturnOrderDelete(param).then((res) => {
        if (res.success) {
          this.$message.success('删除成功')
          this.$refs.table.refresh()
          this.$refs.table.clearRefreshSelected()
        } else {
          this.$message.error('删除失败：' + res.message)
        }
      }).catch((err) => {
        this.$message.error('删除错误：' + err.message)
      })
    },
    audit(record) {
      wcsReturnOrderAudit({ id: record.id }).then((res) => {
        if (res.success) {
          this.$message.success('审核成功')
          this.$refs.table.refresh()
        } else {
          this.$message.error('审核失败：' + res.message)
        }
      }).catch((err) => {
        this.$message.error('审核错误：' + err.message)
      })
    },
    complete(record) {
      wcsReturnOrderComplete({ id: record.id }).then((res) => {
        if (res.success) {
          this.$message.success('完成退货成功')
          this.$refs.table.refresh()
        } else {
          this.$message.error('完成退货失败：' + res.message)
        }
      }).catch((err) => {
        this.$message.error('完成退货错误：' + err.message)
      })
    },
    async showDetail(record) {
      this.detailVisible = true
      this.detailLoading = true
      this.currentRecord = null
      try {
        const res = await wcsReturnOrderGetById({ id: record.id })
        if (res.success && res.data) {
          this.currentRecord = res.data
        } else {
          this.currentRecord = record
        }
      } catch (err) {
        this.currentRecord = record
        this.$message.warning('加载详情失败')
      } finally {
        this.detailLoading = false
      }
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
</style>
