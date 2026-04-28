<template>
  <div>
    <x-card>
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="容器码">
                <a-input v-model="queryParam.name" allow-clear placeholder="模糊查询容器条码" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="精确单码">
                <a-input v-model="queryParam.code" allow-clear placeholder="与容器码完全一致" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="状态">
                <a-select v-model="queryParam.billStatus" allow-clear placeholder="全部" style="width: 100%">
                  <a-select-option value="空闲">空闲</a-select-option>
                  <a-select-option value="已绑定">已绑定</a-select-option>
                  <a-select-option value="待回库">待回库</a-select-option>
                  <a-select-option value="待上架">待上架</a-select-option>
                  <a-select-option value="堆垛中">堆垛中</a-select-option>
                  <a-select-option value="已上架">已上架</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :md="24" :sm="24">
              <a-button type="primary" @click="$refs.table.refresh(true)">查询</a-button>
              <a-button style="margin-left: 8px" @click="() => queryParam = {}">重置</a-button>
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
        :row-key="(r) => r.id"
        :pagination="{
          pageSizeOptions: ['10', '20', '50', '100'],
          showSizeChanger: true,
          pageSize: 20,
          showTotal: (total) => `共 ${total} 条`
        }"
      >
        <template slot="operator">
          <a-button type="primary" icon="plus" @click="openCreate">新建容器</a-button>
        </template>
        <span slot="status" slot-scope="text">
          <a-tag :color="statusColor(text)">{{ text || '—' }}</a-tag>
        </span>
        <span slot="putaway" slot-scope="text, record">
          <span v-if="record.currentPutawayOrderNo">{{ record.currentPutawayOrderNo }}</span>
          <span v-else class="text-muted">—</span>
        </span>
        <span slot="putawayLoc" slot-scope="text, record">
          <span v-if="record.putawayLocationCode">{{ putawayLocLabel(record) }}</span>
          <span v-else class="text-muted">—</span>
        </span>
        <span slot="palletCode" slot-scope="text, record">
          <a @click="openDetail(record)">{{ text || '—' }}</a>
        </span>
      </s-table>
    </a-card>
    <a-modal
      title="新建容器"
      :visible="createVisible"
      :confirmLoading="createSubmitting"
      okText="确定"
      cancelText="取消"
      :destroyOnClose="true"
      @ok="submitCreate"
      @cancel="closeCreate"
    >
      <a-form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="容器码" required>
          <a-input
            v-model="createForm.palletCode"
            allow-clear
            placeholder="与实物条码一致，全局不可重复"
            :maxLength="128"
            @pressEnter="submitCreate"
          />
        </a-form-item>
        <a-form-item :wrapper-col="{ span: 18, offset: 5 }">
          <span style="color: #888; font-size: 12px">创建后为「空闲」状态，可在上架单或 PDA 中绑定使用。</span>
        </a-form-item>
      </a-form>
    </a-modal>

    <a-drawer
      title="容器详情"
      placement="right"
      :width="720"
      :visible="detailVisible"
      :destroy-on-close="true"
      @close="closeDetail"
    >
      <a-spin :spinning="detailLoading">
        <template v-if="detailRecord">
          <a-descriptions :column="1" size="small" bordered>
            <a-descriptions-item label="容器码">{{ detailRecord.palletCode }}</a-descriptions-item>
            <a-descriptions-item label="状态">
              <a-tag :color="statusColor(detailRecord.status)">{{ detailRecord.status || '—' }}</a-tag>
            </a-descriptions-item>
          </a-descriptions>
          <a-divider orientation="left">账面库存（按物料）</a-divider>
          <a-table
            v-if="inventoryRows.length"
            size="small"
            row-key="inventoryId"
            :pagination="false"
            :columns="inventoryColumns"
            :data-source="inventoryRows"
          />
          <a-empty v-else description="暂无正数库存行" />
          <div v-if="showReturnActions" style="margin-top: 16px">
            <a-button type="primary" :loading="returnSubmitting" @click="dispatchReturn(false)">余量回库（自动分配货位）</a-button>
            <a-button style="margin-left: 8px" :loading="returnSubmitting" @click="dispatchReturn(true)">送回原拣选库位</a-button>
            <p class="hint-muted">仅在接驳在途仍有库存且存在已审核出库明细（维护了本容器码）时可下发；整托将回到立库。</p>
          </div>
        </template>
      </a-spin>
    </a-drawer>
  </div>
</template>

<script>
import { STable, XCard } from '@/components'
import { wcsPalletPage, wcsPalletAdd, wcsPalletInventoryByPallet } from '@/api/modular/wcs/WcsPallet'
import { wcsOtherOutboundDispatchReturnToSlotByPallet } from '@/api/modular/wcs/WcsOtherOutbound'

export default {
  components: { STable, XCard },
  data () {
    return {
      createVisible: false,
      createSubmitting: false,
      createForm: { palletCode: '' },
      queryParam: {},
      detailVisible: false,
      detailLoading: false,
      detailRecord: null,
      inventoryRows: [],
      returnSubmitting: false,
      dockTransitCode: 'V-WCS-DOCK-TRANSIT',
      inventoryColumns: [
        { title: '物料编码', dataIndex: 'materialCode', width: 120 },
        { title: '物料名称', dataIndex: 'materialName', ellipsis: true },
        { title: '数量', dataIndex: 'quantity', width: 88 },
        { title: '单位', dataIndex: 'unit', width: 72 },
        { title: '批次', dataIndex: 'batchNo', width: 120 },
        { title: '库位编码', dataIndex: 'locationCode', width: 140 }
      ],
      columns: [
        { title: '容器码', dataIndex: 'palletCode', width: 180, scopedSlots: { customRender: 'palletCode' } },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 100 },
        { title: '占用上架单', key: 'putaway', scopedSlots: { customRender: 'putaway' }, width: 200 },
        { title: '上架库位', key: 'putawayLoc', scopedSlots: { customRender: 'putawayLoc' }, width: 220 },
        { title: '更新时间', dataIndex: 'updatedTime', width: 170 },
        { title: '创建时间', dataIndex: 'createdTime', width: 170 }
      ]
    }
  },
  computed: {
    showReturnActions () {
      const r = this.detailRecord
      if (!r || !this.inventoryRows.length) return false
      const st = r.status || ''
      if (st !== '待回库' && st !== '已绑定') return false
      return this.inventoryRows.some((x) => (x.locationCode || '') === this.dockTransitCode)
    }
  },
  methods: {
    openCreate () {
      this.createForm = { palletCode: '' }
      this.createVisible = true
    },
    closeCreate () {
      this.createVisible = false
      this.createForm = { palletCode: '' }
    },
    submitCreate () {
      const code = (this.createForm.palletCode || '').trim()
      if (!code) {
        this.$message.warning('请输入容器码')
        return
      }
      this.createSubmitting = true
      wcsPalletAdd({ palletCode: code })
        .then((res) => {
          if (res.success) {
            this.$message.success(res.message || '创建成功')
            this.closeCreate()
            this.$refs.table && this.$refs.table.refresh()
          } else {
            this.$message.error(res.message || '创建失败')
          }
        })
        .catch(() => {})
        .finally(() => {
          this.createSubmitting = false
        })
    },
    statusColor (s) {
      if (s === '空闲') return 'default'
      if (s === '已绑定') return 'blue'
      if (s === '待回库') return 'orange'
      if (s === '待上架') return 'cyan'
      if (s === '堆垛中') return 'purple'
      if (s === '已上架') return 'green'
      return 'default'
    },
    openDetail (record) {
      this.detailRecord = record
      this.detailVisible = true
      this.loadInventoryForDetail()
    },
    closeDetail () {
      this.detailVisible = false
      this.detailRecord = null
      this.inventoryRows = []
    },
    loadInventoryForDetail () {
      if (!this.detailRecord || !this.detailRecord.palletCode) {
        this.inventoryRows = []
        return
      }
      this.detailLoading = true
      wcsPalletInventoryByPallet({ palletCode: this.detailRecord.palletCode })
        .then((res) => {
          this.inventoryRows = (res && res.success && res.data) ? res.data : []
        })
        .catch(() => {
          this.inventoryRows = []
        })
        .finally(() => {
          this.detailLoading = false
        })
    },
    dispatchReturn (preferOriginalSlot) {
      if (!this.detailRecord || !this.detailRecord.palletCode) return
      this.returnSubmitting = true
      wcsOtherOutboundDispatchReturnToSlotByPallet({
        palletCode: this.detailRecord.palletCode,
        preferOriginalSlot: !!preferOriginalSlot,
        targetLocationId: null
      })
        .then((res) => {
          if (res.success) {
            this.$message.success(res.message || '已下发余量回库任务')
            this.loadInventoryForDetail()
            this.$refs.table && this.$refs.table.refresh()
          } else {
            this.$message.error(res.message || '下发失败')
          }
        })
        .catch((e) => {
          this.$message.error((e && e.message) || '下发失败')
        })
        .finally(() => {
          this.returnSubmitting = false
        })
    },
    putawayLocLabel (record) {
      const code = record.putawayLocationCode || ''
      const name = record.putawayLocationName || ''
      if (code && name) return `${code} / ${name}`
      return code || name || '—'
    },
    loadData (parameter) {
      return wcsPalletPage(Object.assign(parameter, this.queryParam)).then((res) => res.data)
    }
  }
}
</script>

<style scoped>
.text-muted {
  color: #999;
}
.hint-muted {
  margin-top: 8px;
  color: #888;
  font-size: 12px;
  line-height: 1.5;
}
</style>
