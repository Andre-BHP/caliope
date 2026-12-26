# Publica en GitHub Pages una copia limpia: un commit por entrega, con el correo privado de GitHub y sin ENCARGO.md
# (tiene rutas de la computadora). La historia local no se sube ni se toca. La primera vez crea el repositorio PUBLICO.
# Uso:    powershell -ExecutionPolicy Bypass -File herramientas/publicar.ps1
# Ensayo: agregar -Ensayo (prepara y revisa la copia, sin tocar GitHub)
param([string]$Repo = 'caliope', [string]$Mensaje = 'Caliope, una galaxia de poemas', [switch]$Ensayo)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Assert-Ok([string]$que) { if ($LASTEXITCODE -ne 0) { throw "Fallo: $que" } }

if (git status --porcelain) { throw 'Hay cambios sin guardar en git.' }
$usuario = gh api user --jq .login; Assert-Ok 'gh sin sesion (correr: gh auth login)'
$correo = gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"'.Replace('"', '\"'); Assert-Ok 'leer el correo privado'

$copia = '.cache/publico'
if (-not (Test-Path "$copia/.git")) { git init -q -b main $copia; Assert-Ok 'preparar la copia' }
# la entrega siempre parte de lo publicado, aunque la copia sea nueva o venga de otra carpeta: asi basta un push normal
$existe = (gh repo list $usuario --limit 500 --json name --jq '.[].name') -contains $Repo; Assert-Ok 'buscar el repositorio'
if ($existe) {
  if (-not (git -C $copia remote)) { git -C $copia remote add origin "https://github.com/$usuario/$Repo.git"; Assert-Ok 'enlazar el repositorio' }
  git -C $copia fetch -q origin main; Assert-Ok 'traer lo publicado'
  git -C $copia reset -q --soft origin/main; Assert-Ok 'partir de lo publicado'
}
git -C $copia config user.name $usuario
git -C $copia config user.email $correo
git -C $copia config core.autocrlf false
if (git -C $copia ls-files) { git -C $copia rm -rqf .; Assert-Ok 'vaciar la copia' }
git archive -o .cache/publico.tar HEAD -- . ':!ENCARGO.md'; Assert-Ok 'copiar'
tar -xf .cache/publico.tar -C $copia; Assert-Ok 'extraer'
Remove-Item .cache/publico.tar
# el README lleva arriba, tras el titulo y la descripcion, el enlace de la pagina (regla de Andre, 2026-12-23)
$pagina = "https://$($usuario.ToLower()).github.io/$Repo/"
$arriba = (Get-Content "$copia/README.md" -TotalCount 8 -Encoding UTF8) -join ' '
if (-not $arriba.Contains($pagina)) { throw "Falta $pagina en las primeras lineas del README.md" }
git -C $copia add -A; Assert-Ok 'agregar'
# nada debe llevar el correo de los commits locales ni la carpeta personal
$buscar = @('-e', (git log -1 --format=%ae), '-e', "Users/$env:USERNAME", '-e', "Users\$env:USERNAME", '-e', "Users\\$env:USERNAME")
$malos = git -C $copia grep --cached -IliF @buscar
if ($malos) { throw "Datos personales en: $malos" }
if (git -C $copia status --porcelain) {
  git -C $copia commit -q -m $Mensaje -m 'Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>'; Assert-Ok 'commit'
}
git -C $copia log --format='%h %an <%ae> %s'
if ($Ensayo) { Write-Output "Ensayo bien. Publicaria https://$($usuario.ToLower()).github.io/$Repo/"; exit 0 }

if (-not $existe) {
  gh repo create $Repo --public --source $copia --remote origin --description 'Una galaxia de poemas de dominio publico de todo el mundo, en su idioma original.'; Assert-Ok 'crear el repositorio'
  gh api -X POST "repos/$usuario/$Repo/pages" -f build_type=workflow | Out-Null; Assert-Ok 'encender Pages'
}
git -C $copia push -q -u origin main; Assert-Ok 'subir main'
Write-Output "Listo en unos minutos: https://$($usuario.ToLower()).github.io/$Repo/"
