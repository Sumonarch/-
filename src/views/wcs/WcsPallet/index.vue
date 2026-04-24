<template>
  <div>
    <x-card>
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="托盘码">
                <a-input v-model="queryParam.name" allow-clear placeholder="模糊查询托盘条码" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="精确单码">
                <a-input v-model="queryParam.code" allow-clear placeholder="与托盘码完全一致" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="状态">
                <a-select v-model="queryParam.billStatus" allow-clear placeholder="全部" style="width: 100%">
                  <a-select-option value="空闲">空闲</a-select-option>
                  <a-select-option value="已绑定">已绑定</a-select-option>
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
          <a-button type="primary" icon="plus" @click="openCreate">新建托盘</a-button>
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
      </s-table>
    </a-card>
    <a-modal
      title="新建托盘"
      :visible="createVisible"
      :confirmLoading="createSubmitting"
      okText="确定"
      cancelText="取消"
      :destroyOnClose="true"
      @ok="submitCreate"
      @cancel="closeCreate"
    >
      <a-form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="托盘码" required>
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
  </div>
</template>

<script>
import { STable, XCard } from '@/components'
import { wcsPalletPage, wcsPalletAdd } from '@/api/modular/wcs/WcsPallet'

export default {
  components: { STable, XCard },
  data () {
    return {
      createVisible: false,
      createSubmitting: false,
      createForm: { palletCode: '' },
      queryParam: {},
      columns: [
        { title: '托盘码', dataIndex: 'palletCode', width: 180 },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 100 },
        { title: '占用上架单', key: 'putaway', scopedSlots: { customRender: 'putaway' }, width: 200 },
        { title: '上架库位', key: 'putawayLoc', scopedSlots: { customRender: 'putawayLoc' }, width: 220 },
        { title: '更新时间', dataIndex: 'updatedTime', width: 170 },
        { title: '创建时间', dataIndex: 'createdTime', width: 170 }
      ]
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
        this.$message.warning('请输入托盘码')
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
      if (s === '已上架') return 'green'
      return 'default'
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
</style>
