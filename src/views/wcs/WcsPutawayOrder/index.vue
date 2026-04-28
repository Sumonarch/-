<template>
  <div>
    <x-card>
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="上架单号">
                <a-input v-model="queryParam.code" allow-clear placeholder="上架单号" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="入库单号">
                <a-input v-model="queryParam.inboundOrderNo" allow-clear placeholder="关联其它入库单号" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label=" ">
                <a-button type="primary" @click="$refs.table.refresh(true)">查询</a-button>
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="48" style="margin-top: 8px">
            <a-col :md="8" :sm="24">
              <a-form-item label="关键词">
                <a-input v-model="queryParam.name" allow-clear placeholder="上架单号/容器" />
              </a-form-item>
            </a-col>
          </a-row>
        </a-form>
      </div>
    </x-card>
    <a-card :bordered="false">
      <s-table
        ref="table"
        :columns="columns"
        :data="loadData"
        :rowKey="(r) => r.id"
        :pagination="{ pageSize: 20, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` }"
      >
        <template slot="operator">
          <a-button type="primary" icon="plus" @click="handleAdd">新增上架单</a-button>
        </template>
        <span slot="orderCodeLink" slot-scope="text, record">
          <a @click="showDetail(record)">{{ text }}</a>
        </span>
        <span slot="status" slot-scope="text">
          <a-tag :color="statusColor(text)">{{ statusText(text) }}</a-tag>
        </span>
        <span slot="action" slot-scope="text, record">
          <a-dropdown>
            <a class="ant-dropdown-link">更多 <a-icon type="down" /></a>
            <a-menu slot="overlay">
              <a-menu-item v-if="record.status === '待上架'">
                <a @click="$refs.editForm.edit(record)">编辑</a>
              </a-menu-item>
              <a-menu-item v-if="record.status === '待上架'">
                <a-popconfirm title="确认上架后将入账并占用库位？" @confirm="() => auditPutaway(record)">
                  <a>确认上架</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="record.status === '已上架'">
                <a-popconfirm title="生成堆垛任务并入队？" @confirm="() => executeStacker(record)">
                  <a>执行上架</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="showRedispatch(record)">
                <a-popconfirm title="重新下发堆垛任务？" @confirm="() => redispatch(record)">
                  <a>重新下发堆垛</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="record.status === '已上架'">
                <a-popconfirm title="冲减库存并释放？" @confirm="() => unAuditPutaway(record)">
                  <a>反审核</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="record.status === '待上架'">
                <a-popconfirm title="确认删除？" @confirm="() => singleDelete(record)">
                  <a>删除</a>
                </a-popconfirm>
              </a-menu-item>
            </a-menu>
          </a-dropdown>
        </span>
      </s-table>
      <edit-form ref="editForm" @ok="handleOk" />
      <a-drawer title="上架明细" placement="right" width="60%" :visible="detailVisible" @close="detailVisible = false" :destroyOnClose="true">
        <a-spin :spinning="detailLoading">
          <div v-if="current">
            <a-descriptions bordered size="small">
              <a-descriptions-item label="上架单号">{{ current.orderCode }}</a-descriptions-item>
              <a-descriptions-item label="入库单号">{{ current.inboundOrderNo || '—' }}</a-descriptions-item>
              <a-descriptions-item label="入库模式">{{ current.inboundMode || '—' }}</a-descriptions-item>
              <a-descriptions-item label="容器号">{{ current.palletCode || '—' }}</a-descriptions-item>
              <a-descriptions-item label="上架库位">{{ current.locationCode || '—' }}</a-descriptions-item>
              <a-descriptions-item label="自动分配">{{ current.useAutoLocation ? '是' : '否' }}</a-descriptions-item>
              <a-descriptions-item label="状态">{{ statusText(current.status) }}</a-descriptions-item>
            </a-descriptions>
            <a-space v-if="current.status === '待上架'" style="margin-bottom: 12px">
              <a-button type="primary" @click="openRebindPallet">改绑容器</a-button>
              <span style="color: #888; font-size: 12px">自动解除原容器并绑定新码（一单一容器）</span>
            </a-space>
            <a-divider />
            <a-table :columns="detailCols" :data-source="current.details || []" row-key="id" :pagination="false" size="small" />
          </div>
        </a-spin>
      </a-drawer>
    </a-card>
    <a-modal
      title="改绑容器"
      :visible="rebindPalletVisible"
      :confirmLoading="rebindPalletLoading"
      okText="确定"
      cancelText="取消"
      @ok="submitRebindPallet"
      @cancel="rebindPalletVisible = false"
    >
      <a-input
        v-model="rebindPalletCode"
        placeholder="新容器（托盘）码（与实物一致）"
        :maxLength="128"
        @pressEnter="submitRebindPallet"
      />
      <p style="margin-top: 8px; color: #888; font-size: 12px">与当前容器相同时不提交；新容器不得占用在其它未完结上架单上。</p>
    </a-modal>
  </div>
</template>

<script>
import { STable, XCard } from '@/components'
import {
  wcsPutawayOrderPage,
  wcsPutawayOrderGetById,
  wcsPutawayOrderDelete,
  wcsPutawayOrderAuditPutaway,
  wcsPutawayOrderUnAuditPutaway,
  wcsPutawayOrderExecutePutawayWarehouse,
  wcsPutawayOrderRedispatchStackerTasks,
  wcsPutawayOrderReplacePallet
} from '@/api/modular/wcs/WcsPutawayOrder'
import editForm from './editForm'

export default {
  components: { STable, XCard, editForm },
  data () {
    return {
      rebindPalletVisible: false,
      rebindPalletLoading: false,
      rebindPalletCode: '',
      queryParam: {},
      detailVisible: false,
      detailLoading: false,
      current: null,
      detailCols: [
        { title: '物料编码', dataIndex: 'materialCode' },
        { title: '类型', dataIndex: 'putawayLineType' },
        { title: '上架数量', dataIndex: 'shelvingQuantity' },
        { title: '系统箱唛', dataIndex: 'systemCartonLabel', customRender: (t) => t || '—' },
        { title: '外部箱唛', dataIndex: 'externalCartonLabel', customRender: (t) => t || '—' }
      ],
      columns: [
        { title: '上架单号', dataIndex: 'orderCode', scopedSlots: { customRender: 'orderCodeLink' } },
        { title: '入库单号', dataIndex: 'inboundOrderNo', customRender: (t) => t || '—' },
        { title: '入库模式', dataIndex: 'inboundMode', width: 100, customRender: (t) => t || '—' },
        { title: '容器号', dataIndex: 'palletCode' },
        { title: '库位', dataIndex: 'locationCode' },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' } },
        { title: '创建时间', dataIndex: 'createdTime' },
        { title: '操作', width: 120, scopedSlots: { customRender: 'action' } }
      ],
      loadData: (p) => wcsPutawayOrderPage(Object.assign(p, this.queryParam)).then((res) => {
        const d = res.data
        if (d.rows) {
          d.rows = d.rows.map((r) => ({ ...r, orderCode: r.orderNo }))
        }
        return d
      })
    }
  },
  methods: {
    statusText (s) {
      const m = { 待上架: '待上架', 已上架: '已上架', 上架中: '上架中', 上架完成: '上架完成' }
      return m[s] || s || '—'
    },
    statusColor (s) {
      const m = { 待上架: 'orange', 已上架: 'green', 上架中: 'cyan', 上架完成: 'blue' }
      return m[s] || 'default'
    },
    showRedispatch (r) {
      return r && (r.status === '已上架' || r.status === '上架中' || r.status === '上架完成') && r.stackerDispatchError
    },
    handleAdd () {
      this.$refs.editForm.add()
    },
    handleOk () {
      this.$refs.table.refresh()
    },
    openRebindPallet () {
      if (!this.current || !this.current.id) return
      this.rebindPalletCode = (this.current.palletCode && String(this.current.palletCode).trim()) || ''
      this.rebindPalletVisible = true
    },
    submitRebindPallet () {
      const code = (this.rebindPalletCode || '').trim()
      if (!code) {
        this.$message.warning('请输入新容器（托盘）码')
        return
      }
      if (!this.current || !this.current.id) return
      this.rebindPalletLoading = true
      wcsPutawayOrderReplacePallet({ putawayOrderId: this.current.id, palletCode: code })
        .then((res) => {
          if (res.success) {
            this.$message.success(res.message || '已改绑')
            this.rebindPalletVisible = false
            this.showDetail({ id: this.current.id })
            this.$refs.table.refresh()
          } else {
            this.$message.error(res.message)
          }
        })
        .finally(() => {
          this.rebindPalletLoading = false
        })
    },
    async showDetail (record) {
      this.detailVisible = true
      this.detailLoading = true
      this.current = null
      try {
        const res = await wcsPutawayOrderGetById({ id: record.id })
        if (res.success) {
          const x = res.data
          this.current = { ...x, orderCode: x.orderNo }
        }
      } finally {
        this.detailLoading = false
      }
    },
    auditPutaway (record) {
      wcsPutawayOrderAuditPutaway({ id: record.id }).then((res) => {
        if (res.success) {
          this.$message.success('确认上架成功')
          this.$refs.table.refresh()
        } else this.$message.error(res.message)
      })
    },
    unAuditPutaway (record) {
      wcsPutawayOrderUnAuditPutaway({ id: record.id }).then((res) => {
        if (res.success) {
          this.$message.success('反审核成功')
          this.$refs.table.refresh()
        } else this.$message.error(res.message)
      })
    },
    executeStacker (record) {
      wcsPutawayOrderExecutePutawayWarehouse({ id: record.id }).then((res) => {
        if (res.success) {
          this.$message.success(res.message || '已入队')
          this.$refs.table.refresh()
        } else this.$message.error(res.message)
      })
    },
    redispatch (record) {
      wcsPutawayOrderRedispatchStackerTasks({ id: record.id }).then((res) => {
        if (res.success) {
          this.$message.success(res.message || '已入队')
          this.$refs.table.refresh()
        } else this.$message.error(res.message)
      })
    },
    singleDelete (record) {
      wcsPutawayOrderDelete([{ id: record.id }]).then((res) => {
        if (res.success) {
          this.$message.success('已删除')
          this.$refs.table.refresh()
        } else this.$message.error(res.message)
      })
    }
  }
}
</script>
