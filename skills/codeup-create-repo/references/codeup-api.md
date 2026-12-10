# Codeup API 接入

## 本机配置

| 环境变量 | 用途 |
| --- | --- |
| `CODEUP_TOKEN` | 云效个人访问令牌。启用「代码管理 → 代码仓库 → 读写」。 |
| `CODEUP_ORGANIZATION_ID` | 中心版必填，从组织管理后台的基本信息获取。 |
| `CODEUP_API_DOMAIN` | Region 版的云效实例域名，只填主机名。中心版留空或填 `openapi-rdc.aliyuncs.com`。 |
| `CODEUP_NAMESPACE` | 可选，Codeup 页面显示的代码组名称，或完整组路径。技能查询对应的数字 ID。 |
| `CODEUP_NAMESPACE_ID` | 可选，已知的数字 ID。两项都设置时优先使用 ID。 |

令牌所属账号需有目标组织或代码组的建库权限。从环境变量读取令牌，通过 `x-yunxiao-token` 请求头发送给已核实的云效 HTTPS 接入点。Git remote 使用无凭据的克隆地址，日志仅记录仓库信息和操作结果。[令牌权限](https://help.aliyun.com/zh/yunxiao/developer-reference/obtain-personal-access-token/) · [服务接入点](https://help.aliyun.com/zh/yunxiao/developer-reference/service-access-point-domain/)

## Git 推送认证

推送使用所选协议的 Git 认证。默认使用已配置的 Codeup SSH 密钥。明确指定 HTTPS 时，优先使用本机的 Git 凭据助手，也可在 Git 的认证交互中使用 Codeup 的 HTTPS 克隆账号及支持 Git 写入的个人访问令牌。所选协议的地址或认证出现问题时，报告具体问题，解决后按原协议重试。远程地址保留为无凭据的克隆地址。[Git 认证说明](https://help.aliyun.com/zh/yunxiao/user-guide/how-to-set-up-ssh-or-https-repository-authentication) · [个人认证设置](https://help.aliyun.com/zh/yunxiao/user-guide/personal-authentication-settings/)

## 请求顺序

| 版本 | 代码库集合 URL |
| --- | --- |
| 中心版 | `https://openapi-rdc.aliyuncs.com/oapi/v1/codeup/organizations/{organizationId}/repositories` |
| Region 版 | `https://{domain}/oapi/v1/codeup/repositories` |

- 配置了 `CODEUP_NAMESPACE` 时，令牌需包含「代码管理 → 代码组 → 只读」。组名用 `GET /namespaces?search={组名}` 查询，沿 `x-next-page` 翻页，按返回的 `name` 精确匹配。完整路径用 `GET /namespaces/{URL 编码后的完整路径}` 查询。两个路由都以同版本的代码库集合 URL 的父路径为前缀。得到唯一代码组后使用其 `id`。多个同名组时列出 `fullPath`，用完整路径确认。未找到或查询失败时先核实配置。[查询代码组列表](https://help.aliyun.com/zh/yunxiao/developer-reference/listnamespaces-query-the-code-group-space-list) · [按完整路径查询](https://help.aliyun.com/zh/yunxiao/developer-reference/getnamespace-query-code-group-space-information)
- 用 `GET` 查询集合，按 `search` 过滤并在需要时翻页。指定代码组时用 `namespaceId` 和 `path` 精确匹配。未指定代码组时核对组织根路径，中心版可用 URL 编码后的 `{organizationId}/{仓库名}` 查询单库，Region 版按实例的实际根路径核对 `pathWithNamespace`。鉴权或网络失败时先处理失败原因。[查询列表](https://help.aliyun.com/zh/yunxiao/developer-reference/listrepositories-query-code-base-list) · [查询单库](https://help.aliyun.com/zh/yunxiao/developer-reference/getrepository-query-the-code-base)
- 用 `POST` 向集合发送 UTF-8 JSON。填入相同的 `name` 和 `path`，在 `description` 中原样填写完整的原始名称，设置 `visibility` 为 `private`，设置 `readMeType` 为 `EMPTY`。有目标代码组时传数字 `namespaceId`。创建成功后记录 `id` 和 `webUrl`。[创建代码库](https://help.aliyun.com/zh/yunxiao/developer-reference/createreposition-creates-a-code-base)
- 对集合 URL 后追加 `/{id}` 发起 `GET`。默认用 `sshUrlToRepo` 关联本地 Git。用户明确指定 HTTPS 时，从 `httpUrlToRepo` 取 HTTPS 地址。用 `webUrl` 向用户展示仓库入口。[查询单库](https://help.aliyun.com/zh/yunxiao/developer-reference/getrepository-query-the-code-base)

## PowerShell 示例

把下面的仓库名、原始名称和接口前缀换成本次的值。在其他 Shell 可使用能在进程内读取环境变量的 HTTPS 客户端，沿用相同的请求体和响应字段。

```powershell
$repoName = 'order-management'
$originalName = '订单管理系统'
$apiBase = "https://openapi-rdc.aliyuncs.com/oapi/v1/codeup/organizations/$env:CODEUP_ORGANIZATION_ID"
$repositoriesUrl = "$apiBase/repositories"
$request = @{
    Headers            = @{ 'x-yunxiao-token' = $env:CODEUP_TOKEN }
    MaximumRedirection = 0
    TimeoutSec         = 30
    ErrorAction        = 'Stop'
}
$body = @{
    name        = $repoName
    path        = $repoName
    description = $originalName
    visibility  = 'private'
    readMeType  = 'EMPTY'
}
$group = ([string]$env:CODEUP_NAMESPACE).Trim()
if ($env:CODEUP_NAMESPACE_ID) {
    $namespaceId = 0L
    if (![long]::TryParse($env:CODEUP_NAMESPACE_ID, [ref]$namespaceId) -or $namespaceId -le 0) {
        throw 'CODEUP_NAMESPACE_ID 需要是正整数'
    }
    $body.namespaceId = $namespaceId
} elseif ($group) {
    $encodedGroup = [Uri]::EscapeDataString($group)
    if ($group.Contains('/')) {
        $namespace = Invoke-RestMethod @request -Uri "$apiBase/namespaces/$encodedGroup" -Method Get
    } else {
        $groupsById = @{}
        $page = 1
        do {
            $response = Invoke-WebRequest @request -UseBasicParsing -Method Get `
                -Uri "$apiBase/namespaces?search=$encodedGroup&page=$page&perPage=100"
            $json = [Text.Encoding]::UTF8.GetString($response.RawContentStream.ToArray())
            foreach ($entry in ($json | ConvertFrom-Json)) {
                if ($entry.kind -eq 'group' -and $entry.name -ceq $group) {
                    $groupsById[[long]$entry.id] = $entry
                }
            }
            $nextPage = 0
            $nextPageHeader = [string]@($response.Headers['x-next-page'])[0]
            if ($nextPageHeader -and (![int]::TryParse($nextPageHeader, [ref]$nextPage) -or ($nextPage -gt 0 -and $nextPage -le $page))) {
                throw '代码组查询的分页异常'
            }
            $page = $nextPage
        } while ($page -gt 0)

        if ($groupsById.Count -eq 0) {
            throw "未找到代码组：$group"
        }
        if ($groupsById.Count -gt 1) {
            $paths = ($groupsById.Values | ForEach-Object { $_.fullPath }) -join ', '
            throw "存在同名代码组，请填写完整组路径：$paths"
        }
        $namespace = $groupsById.Values | Select-Object -First 1
    }
    if ($namespace.kind -ne 'group' -or [long]$namespace.id -le 0) {
        throw "无法确认目标代码组：$group"
    }
    $body.namespaceId = [long]$namespace.id
}
```

拿到目标代码组的 ID 后，核对对应路径下的仓库，再在同一会话执行创建请求。

```powershell
$created = Invoke-RestMethod @request -Uri $repositoriesUrl -Method Post `
    -ContentType 'application/json; charset=utf-8' -Body ($body | ConvertTo-Json -Compress)
$created | Select-Object id, webUrl

$repository = Invoke-RestMethod @request -Uri "$repositoriesUrl/$($created.id)" -Method Get
# 用户明确指定 HTTPS 时，将此值改为 $true。
$useHttps = $false
$cloneUrl = if ($useHttps) { $repository.httpUrlToRepo } else { $repository.sshUrlToRepo }
if ([string]::IsNullOrWhiteSpace($cloneUrl) -or ($useHttps -and $cloneUrl -notlike 'https://*')) {
    throw 'Codeup 未返回所选协议的克隆地址'
}
[pscustomobject]@{ Id = $repository.id; WebUrl = $repository.webUrl; CloneUrl = $cloneUrl }
```
