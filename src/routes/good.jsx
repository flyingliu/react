import '/@/assets/css/main.scss'
import { useState, useMemo, useEffect, useCallback } from "react";
import SelectFont from '../components/SelectFont'
import { print } from '/@/assets/js/util'
import { Converter } from 'opencc-js'
import {
  Button,
  ColorPicker,
  Form,
  Input,
  Slider,
  Spin,
  Alert,
  Select,
  Space,
} from 'antd';

const { TextArea } = Input;
const marksCol = {
  4: '4 列',
  8: '8 列',
  10: '10 列',
  20: '20 列',
};
const marksRow = {
  4: '4 行',
  8: '8 行',
  14: '14 行',
  20: '20 行',
};
const marksSize = {
  1.6: '1.6',
  3: '3',
  5: '5',
};
const SCALE = 0.72

const baseUrl = location.hostname === "localhost" ? 'http://localhost:3030/' : 'https://w.zhencai.vip/geeker/'

export default function Good () {
  const mycon = `孤山寺北贾亭西水面初平云脚低几处早莺争暖树谁家新燕啄春泥乱花渐欲迷人眼浅草才能没马蹄最爱湖东行不足绿杨阴里白沙堤
相见时难别亦难，东风无力百花残。春蚕到死丝方尽，蜡炬成灰泪始干。晓镜但愁云鬓改，夜吟应觉月光寒。蓬山此去无多路，青鸟殷勤为探看。`
  const [content, setContent] = useState(mycon)
  const [subcontent, setSubcontent] = useState('二零二一年十月 某某')
  const [col, setCol] = useState(4)
  const [row, setRow] = useState(14)
  const [size, setSize] = useState(1.6)
  const [font, setFont] = useState('楷体')
  const [fontcolor, setFontcolor] = useState('#000000')
  const [gridcolor, setGridcolor] = useState('#000000')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // 作者搜索相关
  const [authorOptions, setAuthorOptions] = useState([])
  const [selectedAuthor, setSelectedAuthor] = useState('')
  const [poetryList, setPoetryList] = useState([])
  const [selectedPoemId, setSelectedPoemId] = useState('')
  const [searchLoading, setSearchLoading] = useState(false)
  const [isTraditional, setIsTraditional] = useState(false) // 标记当前内容是繁体还是简体

  // 诗词查询条件
  const [minLength, setMinLength] = useState('') // 最小长度（默认空）
  const [maxLength, setMaxLength] = useState('') // 最大长度（默认空）
  const [contentSearch, setContentSearch] = useState('') // 诗词内容关键词

  // 创建繁体转简体转换器 (繁体 -> 简体)
  const toSimplified = Converter({ from: 't', to: 'cn' })
  // 创建简体转繁体转换器 (简体 -> 繁体)
  const toTraditional = Converter({ from: 'cn', to: 'tw' })

  // 搜索作者 (带防抖)
  const searchAuthors = useCallback(async (searchText) => {
    if (!searchText.trim()) {
      setAuthorOptions([])
      return
    }

    try {
      setSearchLoading(true)
      const res = await fetch(`${baseUrl}poetry?author=${encodeURIComponent(searchText)}&pageNum=1&pageSize=10`)
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }
      const data = await res.json()
      const list = data?.data?.list || []

      // 提取不重复的作者列表
      const uniqueAuthors = [...new Set(list.map(item => item.author))]
      setAuthorOptions(uniqueAuthors.map(author => ({
        label: author,
        value: author
      })))
    } catch (err) {
      console.error('搜索作者失败:', err)
    } finally {
      setSearchLoading(false)
    }
  }, [])

  // 根据查询条件搜索诗词
  const searchPoetry = useCallback(async () => {
    try {
      setSearchLoading(true)
      setLoading(true)

      // 构建查询参数
      const params = new URLSearchParams()
      params.set('pageNum', '1')
      params.set('pageSize', '100')

      if (selectedAuthor) {
        params.set('author', selectedAuthor)
      }

      if (minLength !== '' || maxLength !== '') {
        if (minLength !== '') {
          params.set('lengthMin', minLength)
        }
        if (maxLength !== '') {
          params.set('lengthMax', maxLength)
        }
      }

      if (contentSearch && contentSearch.trim()) {
        params.set('content', contentSearch.trim())
      }

      const url = `${baseUrl}poetry?${params.toString()}`
      const res = await fetch(url)

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }

      const data = await res.json()
      const list = data?.data?.list || []
      setPoetryList(list)

      if (list.length > 0) {
        // 默认选择第一首
        const poem = list[0]
        const poetryContent = poem.paragraphs?.join('') || ''
        setContent(poetryContent)
        setSubcontent(`${poem.dynasty || ''} ${poem.author || ''}${poem.title || ''}`)
        setSelectedPoemId(poem.id || list[0]._id)
      } else {
        setContent('')
        setSubcontent('二零二一年十月 某某')
      }
      setError(null)
    } catch (err) {
      console.error('搜索诗词失败:', err)
      setError(err.message)
    } finally {
      setLoading(false)
      setSearchLoading(false)
    }
  }, [selectedAuthor, minLength, maxLength, contentSearch])

  // 根据作者加载诗词列表
  const loadPoetryByAuthor = useCallback(async (author) => {
    if (!author) {
      // 没有选择作者时，加载默认诗词
      const res = await fetch(baseUrl + 'poetry')
      const data = await res.json()
      const defaultList = data?.data?.list || []
      if (defaultList.length > 0) {
        const poem = defaultList[0]
        const poetryContent = poem.paragraphs?.join('') || ''
        setContent(poetryContent)
        setSubcontent(`${poem.dynasty || ''} ${poem.author || ''}${poem.title || ''}`)
        setPoetryList(defaultList)
      }
      return
    }

    try {
      setLoading(true)
      const res = await fetch(`${baseUrl}poetry?author=${encodeURIComponent(author)}&pageNum=1&pageSize=100`)
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }
      const data = await res.json()
      const list = data?.data?.list || []
      setPoetryList(list)

      if (list.length > 0) {
        // 默认选择第一首
        const poem = list[0]
        const poetryContent = poem.paragraphs?.join('') || ''
        setContent(poetryContent)
        setSubcontent(`${poem.dynasty || ''} ${poem.author || ''}${poem.title || ''}`)
        setSelectedPoemId(poem.id || list[0]._id)
      } else {
        setContent('')
        setSubcontent('二零二一年十月 某某')
      }
      setError(null)
    } catch (err) {
      console.error('加载诗词失败:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  // 初始化加载
  useEffect(() => {
    loadPoetryByAuthor('')
  }, [loadPoetryByAuthor])

  // 当查询条件变化时，自动搜索 (防抖)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (selectedAuthor || minLength !== '' || maxLength !== '' || contentSearch) {
        searchPoetry()
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [selectedAuthor, minLength, maxLength, contentSearch, searchPoetry])

  // 处理作者选择
  const handleAuthorChange = (value) => {
    setSelectedAuthor(value)
    loadPoetryByAuthor(value)
  }

  // 处理诗词选择
  const handlePoemChange = (poemId) => {
    setSelectedPoemId(poemId)
    const poem = poetryList.find(p => (p.id || p._id) === poemId)
    if (poem) {
      const poetryContent = poem.paragraphs?.join('') || ''
      setContent(poetryContent)
      setSubcontent(`${poem.dynasty || ''} ${poem.author || ''}${poem.title || ''}`)
    }
  }

  // 随机选择一首诗词
  const handleRandomPoem = () => {
    if (poetryList.length > 0) {
      const randomIndex = Math.floor(Math.random() * poetryList.length)
      const poem = poetryList[randomIndex]
      const poemId = poem.id || poem._id
      setSelectedPoemId(poemId)
      const poetryContent = poem.paragraphs?.join('') || ''
      setContent(poetryContent)
      setSubcontent(`${poem.dynasty || ''} ${poem.author || ''}${poem.title || ''}`)
    }
  }

  // 处理繁简转换按钮点击
  const handleConvert = () => {
    if (!content) return

    if (isTraditional) {
      // 当前是繁体，转换为简体
      const convertedContent = toSimplified(content)
      const convertedSubcontent = toSimplified(subcontent)
      setContent(convertedContent)
      setSubcontent(convertedSubcontent)
      setIsTraditional(false)
    } else {
      // 当前是简体，转换为繁体
      const convertedContent = toTraditional(content)
      const convertedSubcontent = toTraditional(subcontent)
      setContent(convertedContent)
      setSubcontent(convertedSubcontent)
      setIsTraditional(true)
    }
  }

  // 处理查询按钮点击
  const handleSearch = () => {
    searchPoetry()
  }

  // 重置查询条件
  const handleReset = () => {
    setMinLength('')
    setMaxLength('')
    setContentSearch('')
    setSelectedAuthor('')
    setPoetryList([])
    setSelectedPoemId('')
    setContent(mycon)
    setSubcontent('二零二一年十月 某某')
  }

  const mycontent = useMemo(() => {
    let arr = content.split('\n\n\n')
    let reg = /\p{Unified_Ideograph}/gu
    let len = row * col
    return arr.filter(Boolean).map((item) => {
      let itemArr = item.match(reg) || []
      return itemArr?.length >= len
        ? itemArr.splice(0, len)
        : [...itemArr, ...Array(len - itemArr.length).fill('')]
    })
  }, [content, col, row])

  return (
    <div className="layout">
      {loading && (
        <div style={{ padding: '20px', textAlign: 'center' }}>
          <Spin tip="加载诗词中..." />
        </div>
      )}

      {error && (
        <Alert
          message="加载失败"
          description={`获取诗词内容失败:${error}`}
          type="error"
          showIcon
          style={{ margin: '20px' }}
        />
      )}

      <main className="main">
        <dl className="dl">
          {
            mycontent.map((page, n) => (
              <dd className="page goodpage" key={n} style={{ color: fontcolor }}>
                <header className="mheader">
                  <h1>书法练习</h1>
                </header>
                <div className="con" style={{ borderColor: gridcolor }}>
                  <div className="good" style={{
                    gridTemplateColumns: 'repeat(' + (col + 1) + ', ' + size + 'cm)',
                    gridTemplateRows: 'repeat(' + row + ', ' + size + 'cm)',
                    font: size * SCALE + 'cm/' + size + 'cm \'' + font,
                  }}>
                    {
                      page.map((item, i) => (
                        <span className="item" style={{ borderColor: gridcolor }} key={i}>{item}</span>
                      ))
                    }
                    <span className="last" style={{
                      borderColor: gridcolor,
                      gridRowEnd: row + 1,
                    }}>
                      <div>{subcontent}</div>
                    </span>
                  </div>
                </div>
                <footer className="mfooter">
                  <ul className="center">
                    <li style={{ opacity: .8 }}>
                      {col} * {row} =
                      {col * row} |
                      {(size * 10).toFixed(1)} MM *
                      {(size * 10).toFixed(1)} MM
                    </li>
                  </ul>
                </footer>
              </dd>
            ))
          }
        </dl>
      </main>
      <aside className="aside">
        <h5 className="subtitle"><span className="uline">打印设置</span></h5>
        <Form
          labelCol={{ span: 4 }}
          wrapperCol={{ span: 19 }}
          layout="horizontal"
          style={{ maxWidth: 800 }}
        >
          {/* 作者搜索 */}
          <Form.Item label="作者搜索">
            <Select
              showSearch
              placeholder="搜索作者 (如:李白)"
              options={authorOptions}
              value={selectedAuthor}
              onChange={handleAuthorChange}
              onSearch={searchAuthors}
              loading={searchLoading}
              allowClear
              style={{ width: '100%' }}
              filterOption={false}
            />
          </Form.Item>

          {/* 诗词选择 */}
          <Form.Item label="选择诗词">
            <Space.Compact style={{ width: '100%' }}>
              <Select
                placeholder={selectedAuthor || minLength > 0 || contentSearch ? '请选择诗词' : '请先选择作者'}
                value={selectedPoemId}
                onChange={handlePoemChange}
                disabled={poetryList.length === 0}
                options={poetryList.map(poem => ({
                  label: `${poem.title} - ${poem.author}`,
                  value: poem.id || poem._id
                }))}
                style={{ flex: 1 }}
                showSearch
                optionFilterProp="children"
                filterOption={(input, option) =>
                  (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                }
              />
              <Button
                type="default"
                onClick={handleRandomPoem}
                disabled={poetryList.length === 0}
                title="随机选择一首"
              >
                🎲 随机
              </Button>
            </Space.Compact>
          </Form.Item>

          {/* 最小长度 */}
          <Form.Item label="最小长度">
            <Input
              type="number"
              min={0}
              max={1000}
              value={minLength}
              onChange={(e) => setMinLength(Number(e.target.value))}
              addonAfter="字"
              style={{ width: '100%' }}
            />
          </Form.Item>

          {/* 最大长度 */}
          <Form.Item label="最大长度">
            <Input
              type="number"
              min={0}
              max={1000}
              value={maxLength}
              onChange={(e) => setMaxLength(Number(e.target.value))}
              addonAfter="字"
              style={{ width: '100%' }}
            />
          </Form.Item>

          {/* 诗词内容搜索 */}
          <Form.Item label="内容搜索">
            <Input
              placeholder="输入诗词内容关键词 (如：明月、春、花...)"
              value={contentSearch}
              onChange={(e) => setContentSearch(e.target.value)}
              allowClear
              onPressEnter={handleSearch}
            />
          </Form.Item>

          {/* 查询操作按钮 */}
          <Form.Item label="操作">
            <Space>
              <Button type="primary" onClick={handleSearch} loading={searchLoading}>
                🔍 查询
              </Button>
              <Button onClick={handleReset}>
                🔄 重置
              </Button>
            </Space>
          </Form.Item>

          <Form.Item label="内容设置">
            <Space.Compact style={{ width: '100%' }} direction="vertical">
              <Button
                type="primary"
                onClick={handleConvert}
                icon="🔄"
                disabled={!content}
              >
                {isTraditional ? '简体转繁体' : '繁体转简体'}
              </Button>
              <TextArea
                onChange={(e) => setContent(e.target.value)}
                value={content}
                rows={4}
                placeholder="诗词内容..." />
            </Space.Compact>
            <hr />
            <Input
              value={subcontent}
              onChange={(e) => setSubcontent(e.target.value)}
              placeholder="落款内容..."
            />
          </Form.Item>
          <Form.Item label="字体设置">

            <SelectFont value={font} onChange={setFont} />
          </Form.Item>
          <Form.Item label="单元格尺寸">
            <Slider
              min={0.5}
              max={10}
              marks={marksSize}
              step={0.1}
              onChange={setSize}
              value={typeof size === 'number' ? size : 1.6}
            />
          </Form.Item>
          <Form.Item label="列数">
            <Slider
              min={1}
              max={50}
              marks={marksCol}
              onChange={setCol}
              value={typeof col === 'number' ? col : 4}
            />
          </Form.Item>
          <Form.Item label="行数">
            <Slider
              min={1}
              max={50}
              marks={marksRow}
              onChange={setRow}
              value={typeof row === 'number' ? row : 4}
            />
          </Form.Item>
          <Form.Item label="字体颜色">
            <ColorPicker value={fontcolor} onChange={(c) => {
              setFontcolor(c.toHexString())
            }} />
          </Form.Item>
          <Form.Item label="格子颜色">
            <ColorPicker value={gridcolor} onChange={(c) => {
              setGridcolor(c.toHexString())
            }} />
          </Form.Item>
          <Form.Item
            wrapperCol={{
              offset: 4,
              span: 16,
            }}
          >
            <Button type="primary" onClick={print}>打印</Button>
          </Form.Item>
        </Form>
      </aside>
    </div>
  )
}
