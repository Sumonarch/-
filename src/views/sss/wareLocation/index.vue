<template>
  <div>
    <x-card v-if="hasPerm('ssswarelocation:page')">
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="库位名称">
                <a-input v-model="queryParam.locationName" allow-clear placeholder="请输入库位名称" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="商品名称">
                <a-input v-model="queryParam.name" allow-clear placeholder="请输入商品名称" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="商品条码">
                <a-input v-model="queryParam.code" allow-clear placeholder="请输入商品条码" />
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
        <template slot="operator" v-if="hasPerm('ssswarelocation:import')">
          <a-button @click="handleImport" icon="upload" type="primary">导入</a-button>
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
          <a-button style="margin-left: 10px" type="primary" :disabled="selectedRowKeys.length < 1"
            v-if="hasPerm('ssswarelocation:clearError')" @click="clearError">
            <a-icon type="rest" />清除错误信息
          </a-button>
          <a-button style="margin-left: 10px" type="danger" :disabled="selectedRowKeys.length < 1"
            v-if="hasPerm('ssswarelocation:delete')" @click="batchDelete">
            <a-icon type="delete" />批量删除
          </a-button>
        </template>
        <span slot="action" slot-scope="text, record">
          <a v-if="hasPerm('ssswarelocation:edit')" @click="$refs.editForm.edit(record)">编辑</a>
          <a-divider type="vertical" v-if="hasPerm('ssswarelocation:edit') & hasPerm('ssswarelocation:delete')" />
          <a-popconfirm v-if="hasPerm('ssswarelocation:delete')" placement="topRight" title="确认删除？"
            @confirm="() => singleDelete(record)">
            <a>删除</a>
          </a-popconfirm>
        </span>
        <span slot="errorMsg" slot-scope="text">
          <a-tag :color="text ? 'red' : 'cyan'">{{ text || '无' }}</a-tag>
        </span>
      </s-table>
      <edit-form ref="editForm" @ok="handleOk" />
      <import-form ref="importForm" @ok="handleOk" />
    </a-card>
  </div>
</template>

<script>
  import { STable, XCard, XDown } from '@/components'
  import { sssWareLocationPage, sssWareLocationDelete, sssWareLocationExport, sssWareLocationExportSelected, sssWareLocationClearError } from '@/api/modular/sss/wareLocationManage'
  import importForm from './importForm'
  import editForm from './editForm'

  export default {
    components: {
      XDown,
      XCard,
      STable,
      editForm,
      importForm,
    },

    data() {
      return {
        hasSearched: false, // 新增：标记是否执行过查询
        // 查询参数
        queryParam: {},
        // 表头
        columns: [
          {
            title: '商品名称',
            dataIndex: 'productName'
          },
          {
            title: '商品条码',
            dataIndex: 'productBarcode'
          },
          {
            title: '库位',
            dataIndex: 'locationName'
          },
          {
            title: '类型',
            dataIndex: 'locationType'
          },
          {
            title: '错误信息',
            dataIndex: 'errorMsg',
            scopedSlots: { customRender: 'errorMsg' }
          },
        ],
        // 加载数据方法 必须为 Promise 对象
        loadData: parameter => {
          return sssWareLocationPage(Object.assign(parameter, this.queryParam)).then((res) => {
            return res.data
          })
        },
        selectedRowKeys: [],
        selectedRows: [],
        options: {
          alert: { show: true, clear: () => { this.selectedRowKeys = [] } },
          rowSelection: {
            selectedRowKeys: this.selectedRowKeys,
            onChange: this.onSelectChange
          }
        }
      }
    },

    created() {
      if (this.hasPerm('ssswarelocation:edit') || this.hasPerm('ssswarelocation:delete')) {
        this.columns.push({
          title: '操作',
          width: '150px',
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' }
        })
      }
    },

    methods: {
      /**
       * 导入
       */
      handleImport() {
        this.$refs.importForm.show()
      },

      /**
       * 导出全部
       */
      async handleExport() {
          this.confirmLoading = true
          const response = await sssWareLocationExport(this.queryParam)
          
          this.downloadFile(response, `库位数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
          
          //this.$message.error('导出失败：' + error.message)
      },

      /**
       * 导出选中
       */
      async handleExportSelected() {
        if (this.selectedRowKeys.length === 0) {
          this.$message.warning('请先选择要导出的数据')
          return
        }
        this.confirmLoading = true
        const paramIds = this.selectedRowKeys.map(d => ({ id: d }))
        const response = await sssWareLocationExportSelected(paramIds)
        this.downloadFile(response, `库位数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)

        //this.$message.error('导出失败：' + error.message)
      },

      /**
       * 下载文件通用方法
       */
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
      /**
       * 单个删除
       */
      singleDelete(record) {
        const param = [{ 'id': record.id }]
        this.sssWareLocationDelete(param)
      },
      /**
       * 批量删除
       */
      batchDelete() {
        const paramIds = this.selectedRowKeys.map((d) => {
          return { 'id': d }
        })
        this.sssWareLocationDelete(paramIds)
      },
      /**
       * 删除
       */
      sssWareLocationDelete(param) {
        sssWareLocationDelete(param).then((res) => {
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
      /**
       * 清除错误信息
       */
      clearError() {
        const paramIds = this.selectedRowKeys.map((d) => {
          return { 'id': d }
        })
        sssWareLocationClearError(paramIds).then((res) => {
          if (res.success) {
            this.$message.success('清除成功')
            this.$refs.table.clearRefreshSelected()
          } else {
            this.$message.error('清除失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('清除错误：' + err.message)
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
</style>