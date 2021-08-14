library(RSelenium)
# install.packages('Rcpp')
library(Rcpp)



remDr <- remoteDriver(browserName = "firefox")
remDr$open()


remDr$navigate("https://www.juntadeandalucia.es/institutodeestadisticaycartografia/salud/COVID19.html")

webElem <- remDr$findElement("css selector", ".enlaces > a:nth-child(1)")
webElem$clickElement()


########################################################################################################
###################################### casos diarios por municipios ####################################
########################################################################################################


webElem <- remDr$findElement("css selector", "li.jqtree-folder:nth-child(4) > ul:nth-child(2) > li:nth-child(1) > ul:nth-child(2) > li:nth-child(7) > div:nth-child(1) > span:nth-child(1) > a:nth-child(1)")
webElem$clickElement()


script <- "document.querySelector('iframe').contentWindow.document.querySelectorAll('table')[7].firstElementChild.firstElementChild.children[2].firstElementChild.firstElementChild.firstElementChild.children[1].firstElementChild.click()"
remDr$executeScript(script)


# volver
script <- "document.querySelector('iframe').contentWindow.document.querySelectorAll('table')[7].firstElementChild.firstElementChild.children[2].firstElementChild.firstElementChild.firstElementChild.children[6].firstElementChild.click()"
remDr$executeScript(script)



########################################################################################################
########################################## serie historica corregida ###################################
########################################################################################################


webElem <- remDr$findElement("css selector", ".raiz > ul:nth-child(2) > li:nth-child(1) > ul:nth-child(2) > li:nth-child(2) > div:nth-child(1) > span:nth-child(1) > a:nth-child(1)")
webElem$clickElement()

script <- "document.querySelector('iframe').contentWindow.document.querySelectorAll('table')[7].firstElementChild.firstElementChild.children[0].firstElementChild.firstElementChild.firstElementChild.children[1].firstElementChild.click()"
remDr$executeScript(script)
