<template>
  <div>
    <x-card>
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="格口全码">
                <a-input v-model="queryParam.code" allow-clear placeholder="模糊查询 PortCode" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="播种墙编号">
                <a-input v-model="queryParam.name" allow-clear placeholder="模糊查询 PutWallNo" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="分区">
                <a-input v-model="queryParam.area" allow-clear placeholder="精确 Zone" />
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
        :rowKey="(record) => record.id"
        :pagination="{
          pageSizeOptions: ['10', '20', '50', '100'],
          showSizeChanger: true,
          pageSize: 20,
          showTotal: (total) => `共 ${total} 条`
        }"
      >
        <template slot="operator">
          <a-button type="primary" icon="plus" @click="handleAdd">新增格口</a-button>
        </template>
        <span slot="status" slot-scope="text">
          <a-tag :color="statusColor(text)">{{ statusText(text) }}</a-tag>
        </span>
        <span slot="isEnabled" slot-scope="text">
          <a-tag :color="text ? 'green' : 'default'">{{ text ? '启用' : '停用' }}</a-tag>
        </span>
        <span slot="lightState" slot-scope="text">
          {{ lightText(text) }}
        </span>
        <span slot="action" slot-scope="text, record">
          <a @click="handleEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a-popconfirm title="确认删除？" @confirm="() => handleDelete(record)">
            <a>删除</a>
          </a-popconfirm>
        </span>
      </s-table>

      <a-modal
        :title="modalTitle"
        :width="720"
        :visible="modalVisible"
        :confirmLoading="modalLoading"
        @ok="submitModal"
        @cancel="closeModal"
      >
        <a-form :form="form" layout="vertical">
          <a-form-item v-show="!isAdd" label="Id">
            <a-input v-decorator="['id']" disabled />
          </a-form-item>
          <a-row :gutter="16">
            <a-col :span="8">
              <a-form-item label="播种墙编号">
                <a-input
                  v-decorator="['putWallNo', { rules: [{ required: true, message: '必填' }] }]"
                  placeholder="如 PW-01"
                />
              </a-form-item>
            </a-col>
            <a-col :span="8">
              <a-form-item label="分区">
                <a-input
                  v-decorator="['zone', { rules: [{ required: true, message: '必填' }] }]"
                  placeholder="如 A"
                />
              </a-form-item>
            </a-col>
            <a-col :span="8">
              <a-form-item label="格口号">
                <a-input
                  v-decorator="['portNo', { rules: [{ required: true, message: '必填' }] }]"
                  placeholder="区内序号"
                />
              </a-form-item>
            </a-col>
          </a-row>
          <a-form-item label="格口全码（可空）" extra="留空时默认：播种墙编号-分区-格口号">
            <a-input v-decorator="['portCode']" placeholder="例：PW-02-A-01，留空则自动生成" />
          </a-form-item>
          <a-row :gutter="16">
            <a-col :span="12">
              <a-form-item label="状态">
                <a-select v-decorator="['status', { initialValue: 'Empty' }]" placeholder="状态">
                  <a-select-option value="Empty">空闲</a-select-option>
                  <a-select-option value="Allocated">已分配</a-select-option>
                  <a-select-option value="Sorting">分拣中</a-select-option>
                  <a-select-option value="Full">已满</a-select-option>
                  <a-select-option value="Locked">锁定</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="灯态">
                <a-select v-decorator="['lightState', { initialValue: 0 }]">
                  <a-select-option :value="0">灭</a-select-option>
                  <a-select-option :value="1">常亮</a-select-option>
                  <a-select-option :value="2">闪烁</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="16">
            <a-col :span="8">
              <a-form-item label="当前数量">
                <a-input-number v-decorator="['currentQty', { initialValue: 0 }]" :min="0" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :span="8">
              <a-form-item label="容量上限">
                <a-input-number v-decorator="['maxQty']" :min="0" style="width: 100%" />
              </a-form-item>
            </a-col>
            <a-col :span="8">
              <a-form-item label="启用">
                <a-switch v-decorator="['isEnabled', { valuePropName: 'checked', initialValue: true }]" />
              </a-form-item>
            </a-col>
          </a-row>
          <a-form-item label="SKU摘要 JSON">
            <a-textarea v-decorator="['skuListJson']" :rows="2" placeholder="可选" />
          </a-form-item>
          <a-form-item label="备注">
            <a-textarea v-decorator="['remark']" :rows="2" />
          </a-form-item>
        </a-form>
      </a-modal>
    </a-card>
  </div>
</template>

<script>
import { STable, XCard } from '@/components'
import {
  wcsPutWallPortPage,
  wcsPutWallPortAdd,
  wcsPutWallPortEdit,
  wcsPutWallPortDelete
} from '@/api/modular/wcs/WcsPutWallPort'

const STATUS_MAP = {
  Empty: '空闲',
  Allocated: '已分配',
  Sorting: '分拣中',
  Full: '已满',
  Locked: '锁定'
}

export default {
  components: { STable, XCard },
  data () {
    return {
      queryParam: {},
      modalVisible: false,
      modalLoading: false,
      isAdd: true,
      modalTitle: '',
      form: this.$form.createForm(this),
      columns: [
        { title: '格口全码', dataIndex: 'portCode', width: 160, ellipsis: true },
        { title: '播种墙', dataIndex: 'putWallNo', width: 100 },
        { title: '分区', dataIndex: 'zone', width: 72 },
        { title: '格口号', dataIndex: 'portNo', width: 88 },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '灯态', dataIndex: 'lightState', width: 72, scopedSlots: { customRender: 'lightState' } },
        { title: '当前/上限', width: 100, customRender: (text, row) => `${row.currentQty ?? 0} / ${row.maxQty != null ? row.maxQty : '—'}` },
        { title: '启用', dataIndex: 'isEnabled', width: 72, scopedSlots: { customRender: 'isEnabled' } },
        { title: '操作', width: 160, dataIndex: 'action', scopedSlots: { customRender: 'action' } }
      ],
      loadData: (parameter) => {
        return wcsPutWallPortPage(Object.assign(parameter, this.queryParam)).then((res) => {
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
    statusText (s) {
      if (!s) return '—'
      return STATUS_MAP[s] || s
    },
    statusColor (s) {
      const c = {
        Empty: 'blue',
        Allocated: 'cyan',
        Sorting: 'orange',
        Full: 'red',
        Locked: 'purple'
      }
      return c[s] || 'default'
    },
    lightText (v) {
      if (v === 1) return '常亮'
      if (v === 2) return '闪烁'
      return '灭'
    },
    handleAdd () {
      this.isAdd = true
      this.modalTitle = '新增播种墙格口'
      this.modalVisible = true
      this.$nextTick(() => {
        this.form.resetFields()
        this.form.setFieldsValue({
          status: 'Empty',
          lightState: 0,
          currentQty: 0,
          isEnabled: true
        })
      })
    },
    handleEdit (record) {
      this.isAdd = false
      this.modalTitle = '编辑播种墙格口'
      this.modalVisible = true
      this.$nextTick(() => {
        const wall = (record.putWallNo || '').trim()
        const z = (record.zone || '').trim()
        const n = (record.portNo || '').trim()
        const legacyAuto = wall && z && n ? `PW-OUT-${z}-${n}` : ''
        let portCode = record.portCode
        const trimmed = (portCode || '').trim()
        if (wall && z && n && (trimmed === legacyAuto || trimmed === '')) {
          portCode = `${wall}-${z}-${n}`
        }
        this.form.setFieldsValue({
          id: record.id,
          portCode,
          putWallNo: record.putWallNo,
          zone: record.zone,
          portNo: record.portNo,
          status: record.status || 'Empty',
          lightState: record.lightState != null ? record.lightState : 0,
          currentQty: record.currentQty,
          maxQty: record.maxQty,
          isEnabled: record.isEnabled !== false,
          skuListJson: record.skuListJson,
          remark: record.remark
        })
      })
    },
    closeModal () {
      this.modalVisible = false
    },
    submitModal () {
      this.modalLoading = true
      this.form.validateFields((err, values) => {
        if (err) {
          this.modalLoading = false
          return
        }
        const payload = {
          ...values,
          maxQty: values.maxQty === undefined || values.maxQty === null || values.maxQty === '' ? null : values.maxQty,
          skuListJson: values.skuListJson || null,
          remark: values.remark || null
        }
        if (!payload.portCode || !String(payload.portCode).trim()) {
          delete payload.portCode
        }
        const api = this.isAdd ? wcsPutWallPortAdd : wcsPutWallPortEdit
        api(payload).then((res) => {
          if (res.success) {
            this.$message.success(this.isAdd ? '添加成功' : '更新成功')
            this.modalVisible = false
            this.$refs.table.refresh()
          } else {
            this.$message.error(res.message || '失败')
          }
        }).catch((e) => {
          this.$message.error(e.message || '请求失败')
        }).finally(() => {
          this.modalLoading = false
        })
      })
    },
    handleDelete (record) {
      wcsPutWallPortDelete([{ id: record.id }]).then((res) => {
        if (res.success) {
          this.$message.success('已删除')
          this.$refs.table.refresh()
        } else {
          this.$message.error(res.message || '删除失败')
        }
      }).catch((e) => {
        this.$message.error(e.message || '删除失败')
      })
    }
  }
}
</script>
