

a <- c("2021-03-08", "2021-03-09", "2021-03-10", "2021-03-11", "2021-03-12", "2021-03-15", "2021-03-16", "2021-03-17", "2021-03-18", "2021-03-19")
a <- as.Date(a)
library(animation)
saveGIF({
for (date in a) {
  
  mapa1 <- datos %>% 
    filter(fecha == date & (territorio %in% c('Axarquía', 'La Vega', 'Costa del Sol', 'Valle del Guadalhorce', 'Serranía', 'Málaga', 'Málaga (distrito)')) == FALSE) %>% 
    left_join(., dfJSON, by=c("territorio"="id")) %>%
    rename(Municipio = territorio, IA = tasa_PDIA_14_dias)
  
  
  p1 <- ggplot() +
    geom_polygon(data = mapa1, aes(x = long, y = lat, fill = round(IA, 2), group = Municipio), color="white") +
    theme_void() + coord_map() + 
    labs(
      title = " Tasa de casos PDIA en los últimos 14 días",
      subtitle = paste0(" Por cada 100000 habitantes a fecha de ", as.Date(date)),
      caption = "Fuente: Informe COVID-19, Junta de Andalucía.  "
    ) +
    scale_fill_gradientn(colours=c("#e8f5b3", "#FFFCAB", "#ffc563", "#ed754f", "#AA4D50"), na.value = "#AA4D50",
                         breaks=c(0, 25, 50, 150, 250),
                         limits=c(0,250))+
    theme(
      plot.title = element_text(color="black", size=15, face="bold.italic"),
      plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
      plot.caption = element_text(color = "black", size = 10, face="italic"),
      legend.title = element_blank(),
      legend.direction = "horizontal",
      legend.position = "bottom",
      legend.text=element_text(size=8, face = "bold"),
      legend.key.width = unit(1, "cm"),
      legend.key.height = unit(0.3, "cm")
    )
  
  print(p1)
  
}
}, movie.name = 'output_file.gif', interval = 0.8, ani.width = 800, ani.height = 418)





#####################################################################################
library(formattable)
prueba <- datos %>% filter(territorio == "Málaga" & fecha >= "2020-10-16") %>% select(fecha, tasa_PDIA_7_dias, tasa_PDIA_14_dias, ocupacion_hospitalizados_anterior, ocupacion_UCI_anterior)
a <- datos_mayores %>% filter(territorio == "Málaga") %>% select(fecha, tasa_PDIA_7_dias, tasa_PDIA_14_dias) %>% rename(tasa_mayores_PDIA_7_dias = tasa_PDIA_7_dias, tasa_mayores_PDIA_14_dias = tasa_PDIA_14_dias)

prueba <- prueba %>% left_join(a) %>% select(fecha, tasa_mayores_PDIA_14_dias, tasa_mayores_PDIA_7_dias, tasa_PDIA_14_dias, tasa_PDIA_7_dias, ocupacion_hospitalizados_anterior, ocupacion_UCI_anterior)

my_format_1 <- formatter("span", style = x ~ ifelse(prueba$tasa_PDIA_14_dias<=25, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                    ifelse(prueba$tasa_PDIA_14_dias>25 & prueba$tasa_PDIA_14_dias<=50, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                           ifelse(prueba$tasa_PDIA_14_dias>50 & prueba$tasa_PDIA_14_dias<=150, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                  ifelse(prueba$tasa_PDIA_14_dias>150 & prueba$tasa_PDIA_14_dias<=250, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))

my_format_2 <- formatter("span", style = x ~ ifelse(prueba$tasa_PDIA_7_dias<=10, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                    ifelse(prueba$tasa_PDIA_7_dias>10 & prueba$tasa_PDIA_7_dias<=25, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                           ifelse(prueba$tasa_PDIA_7_dias>25 & prueba$tasa_PDIA_7_dias<=75, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                  ifelse(prueba$tasa_PDIA_7_dias>75 & prueba$tasa_PDIA_7_dias<=125, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))

my_format_3 <- formatter("span", style = x ~ ifelse(prueba$tasa_mayores_PDIA_14_dias<=20, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                    ifelse(prueba$tasa_mayores_PDIA_14_dias>20 & prueba$tasa_mayores_PDIA_14_dias<=50, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                           ifelse(prueba$tasa_mayores_PDIA_14_dias>50 & prueba$tasa_mayores_PDIA_14_dias<=100, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                  ifelse(prueba$tasa_mayores_PDIA_14_dias>100 & prueba$tasa_mayores_PDIA_14_dias<=150, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))

my_format_4 <- formatter("span", style = x ~ ifelse(prueba$tasa_mayores_PDIA_7_dias<=10, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                    ifelse(prueba$tasa_mayores_PDIA_7_dias>10 & prueba$tasa_mayores_PDIA_7_dias<=25, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                           ifelse(prueba$tasa_mayores_PDIA_7_dias>25 & prueba$tasa_mayores_PDIA_7_dias<=50, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                  ifelse(prueba$tasa_mayores_PDIA_7_dias>50 & prueba$tasa_mayores_PDIA_7_dias<=75, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))

my_format_5 <- formatter("span", style = x ~ ifelse(prueba$ocupacion_hospitalizados_anterior<=2, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                    ifelse(prueba$ocupacion_hospitalizados_anterior>2 & prueba$ocupacion_hospitalizados_anterior<=5, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                           ifelse(prueba$ocupacion_hospitalizados_anterior>5 & prueba$ocupacion_hospitalizados_anterior<=10, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                  ifelse(prueba$ocupacion_hospitalizados_anterior>10 & prueba$ocupacion_hospitalizados_anterior<=15, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))

my_format_6 <- formatter("span", style = x ~ ifelse(prueba$ocupacion_UCI_anterior<=5, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                    ifelse(prueba$ocupacion_UCI_anterior>5 & prueba$ocupacion_UCI_anterior<=10, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                           ifelse(prueba$ocupacion_UCI_anterior>10 & prueba$ocupacion_UCI_anterior<=15, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                  ifelse(prueba$ocupacion_UCI_anterior>15 & prueba$ocupacion_UCI_anterior<=25, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))


formattable(prueba, col.names = c("territorio", "Fecha", "IA 14 días (> 65 años)", "IA 7 días (> 65 años)", "IA 14 días", "IA 7 días",  "% hospitalización", "% UCI"), list(
  fecha = formatter("span", style = ~ style(color = "black",font.weight = "bold")),
  area(col = 3) ~ my_format_3,
  area(col = 4) ~ my_format_4,
  area(col = 5) ~ my_format_1,
  area(col = 6) ~ my_format_2,
  area(col = 7) ~ my_format_5,
  area(col = 8) ~ my_format_6
))




####################################### UCI/TOTAL ############################################

ggplot(hospitales, aes(x = fecha)) +
  
  geom_area(aes(y = total), stat = "identity", size = .1, fill = "#8a61ad") + 
  geom_line(aes(y = (UCI / total)*4500), size = 1, color = "#e1cef1") +
  scale_y_continuous(name = "Ingresos totales", 
                     sec.axis = sec_axis(~./4500, name = "% UCI", labels = function(b) { paste0(round(b * 100, 0), "%")})) + 
  scale_x_date(name = NULL) +
  theme_bw()


############################### TASA 14 VS TASA 7 ###############################
ggplot(datos %>% filter(territorio == "Málaga"), aes(fecha, tasa_PDIA_14_dias/(tasa_PDIA_7_dias*2))) + geom_line(size = 1.1, color = "#AA4D50") + theme_minimal() + 
  geom_hline(yintercept = 1, color = "black", size = 0.8, linetype = "dashed") + scale_y_continuous(name = NULL,limits=c(0,2)) +  xlab(NULL) +
  labs(title = "Comparación de la incidencia en las dos últimas semanas",
       subtitle = "Si es menor que 1, los casos han aumentando en los últimos 7 días con respecto a la semana anterior. Si es mayor que 1, lo contrario.",
       caption = "Fuente: Informe COVID, Junta de Andalucía.  ") +
  theme(
    plot.title = element_text(color="black", size=15, face="bold"),
    plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
    plot.caption = element_text(color = "black", size = 10, face="italic")) 

ggplot(datos %>% filter(territorio == "Málaga" & fecha >= "2021-03-01"), aes(fecha, tasa_PDIA_14_dias)) + geom_line(size = 1.1, color = "#AA4D50") + theme_minimal() + 
  scale_y_continuous(name = NULL, limits = c(0,200)) +  xlab(NULL) +
  labs(title = "IA14",
       caption = "Fuente: Informe COVID, Junta de Andalucía.  ") +
  theme(
    plot.title = element_text(color="black", size=15, face="bold"),
    plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
    plot.caption = element_text(color = "black", size = 10, face="italic")) 

ggplot(datos %>% filter(territorio == "Málaga" & fecha >= "2021-02-15"), aes(fecha, tasa_PDIA_7_dias)) + geom_line(size = 1.1, color = "#AA4D50") + theme_minimal() + 
  scale_y_continuous(name = NULL, limits = c(0,200)) +  xlab(NULL) +
  labs(title = "IA7", caption = "Fuente: Informe COVID, Junta de Andalucía.  ") +
  theme(
    plot.title = element_text(color="black", size=15, face="bold"),
    plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
    plot.caption = element_text(color = "black", size = 10, face="italic")) 



##############################
levels <- c("16 - 17 años", "18 - 24 años", "25 - 49 años", "50 - 59 años", "60 - 69 años", "70 - 79 años", "≥ 80 años")

ggplot(vacunas_edad %>% filter(fecha == max(fecha)), aes(x=factor(edades, levels=levels), y=`% una dosis`, label = paste0(round(`% una dosis`, 2), '%'))) +
  geom_col(fill = "#def090") + 
  scale_y_continuous(name = NULL, limits = range(0,100)) + scale_x_discrete(name = NULL, labels = vacunas_edad$edades) +
  theme_bw() + 
  geom_text(position = position_dodge(width = .9),    # move to center of bars
            vjust = -0.5,    # nudge above top of bar
            hjust = 0.5,
            size = 3.5) +
  labs(title = "Porcentaje de la población con al menos una dosis por rango de edad",
       subtitle = paste0("En Andalucía. Actualizado a fecha de ", max(as.Date(vacunas_edad$fecha)),"."),
       caption = "Fuente: Ministerio de Sanidad") +
  theme(
    plot.title = element_text(color="black", size=15, face="bold"),
    plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
    axis.title.y = element_text(color="black", size=10, face="italic"),
    plot.caption = element_text(color = "black", size = 10, face="italic"),
    axis.text.x = element_text(angle = 45, vjust = 1, hjust=1),
    strip.background = element_rect(color="black", fill="white", size=1, linetype="solid"), legend.position = "none")

levels <- c("16 - 17 años", "18 - 24 años", "25 - 49 años", "50 - 59 años", "60 - 69 años", "70 - 79 años", "≥ 80 años")


ggplot(data = vacunas_edad %>% filter(fecha == max(fecha)), aes(x = factor(edades, levels=levels), y = `% una dosis`, label = paste0(round(`% una dosis`, 2), '%'))) + 
  geom_col(fill = "#def090")+
  geom_col(data = vacunas_edad %>% filter(fecha == max(fecha)), aes(x = factor(edades, levels=levels), y = `% dos dosis`),
           fill = "#18ac5b") + 
  scale_y_continuous(name = NULL, limits = range(0,100)) + scale_x_discrete(name = NULL, labels = vacunas_edad$edades) +
  theme_bw() + coord_flip() +
  geom_text(position = position_dodge(width = .9),    # move to center of bars
            vjust = 0,    # nudge above top of bar
            hjust = -0.25,
            size = 3.5) +
  labs(title = "Porcentaje de la población vacunada por rango de edad",
       subtitle = paste0("En Andalucía. Actualizado a fecha de ", max(as.Date(vacunas_edad$fecha)),"."),
       caption = "Fuente: Ministerio de Sanidad") +
  theme(
    plot.title = element_text(color="black", size=15, face="bold"),
    plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
    axis.title.y = element_text(color="black", size=10, face="italic"),
    plot.caption = element_text(color = "black", size = 10, face="italic"),
    axis.text.x = element_text(vjust = 1, hjust=1),
    strip.background = element_rect(color="black", fill="white", size=1, linetype="solid"), legend.position = "none")


###################################################

library(gganimate)
levels <- c("16 - 17 años", "18 - 24 años", "25 - 49 años", "50 - 59 años", "60 - 69 años", "70 - 79 años", "≥ 80 años")

g <- ggplot(data = vacunas_edad, aes(x = factor(edades, levels=levels), y = `% una dosis`, label = paste0(round(`% una dosis`, 2), '%'))) + 
  geom_col(fill = "#def090") +
  geom_col(data = vacunas_edad, aes(x = factor(edades, levels=levels), y = `% dos dosis`),
           fill = "#18ac5b") + 
  scale_y_continuous(name = NULL, limits = range(0,100)) + scale_x_discrete(name = NULL, labels = vacunas_edad$edades) +
  theme_bw() + coord_flip() + transition_time(fecha) +
  geom_text(position = position_dodge(width = .9),    
            vjust = 0,    
            hjust = -0.25,
            size = 3.5) +
  labs(title = "Porcentaje de la población vacunada por rango de edad",
       subtitle = paste0("En Andalucía. Actualizado a fecha de ", as.Date(vacunas_edad$fecha),"."),
       caption = "Fuente: Ministerio de Sanidad") +
  theme(
    plot.title = element_text(color="black", size=15, face="bold"),
    plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
    axis.title.y = element_text(color="black", size=10, face="italic"),
    plot.caption = element_text(color = "black", size = 10, face="italic"),
    axis.text.x = element_text(vjust = 1, hjust=1),
    strip.background = element_rect(color="black", fill="white", size=1, linetype="solid"), legend.position = "none")

animate(g, nframes = 100, fps = 10, height = 1200, width = 1200, res = 150)



##################
a <- vacunas_edad$fecha # c("2021-04-01", "2021-04-03")
a <- as.Date(a)
library(animation)
library(ggtext)

saveGIF({
  for (date in a) {
    
    levels <- c("16 - 17 años", "18 - 24 años", "25 - 49 años", "50 - 59 años", "60 - 69 años", "70 - 79 años", "≥ 80 años")
    
    p1 <- ggplot(data = vacunas_edad %>% filter(fecha == as.Date(date)), aes(x = factor(edades, levels=levels), y = `% una dosis`, label = paste0(round(`% una dosis`, 2), '%'))) + 
      geom_col(fill = "#def090") +
      geom_col(data = vacunas_edad %>% filter(fecha == as.Date(date)), aes(x = factor(edades, levels=levels), y = `% dos dosis`),
               fill = "#18ac5b") + 
      scale_y_continuous(name = NULL, limits = range(0,100)) + scale_x_discrete(name = NULL, labels = vacunas_edad$edades) +
      theme_bw() + coord_flip() +
      geom_text(position = position_dodge(width = .9),    
                vjust = 0,    
                hjust = -0.25,
                size = 3.5) +
      labs(title = "Porcentaje de la población vacunada por rango de edad",
           subtitle = paste0("En Andalucía. Actualizado a fecha de ", as.Date(date),"."),
           caption = "Fuente: Ministerio de Sanidad") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        axis.title.y = element_text(color="black", size=10, face="italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        axis.text.x = element_text(vjust = 1, hjust=1),
        strip.background = element_rect(color="black", fill="white", size=1, linetype="solid"), legend.position = "none") 
    
    print(p1)
    
  }
}, movie.name = 'output_vacine.gif', interval = 0.1, ani.width = 800, ani.height = 418)


a <- c("2021-04-01", "2021-04-08", "2021-04-15", "2021-04-22", "2021-04-29", "2021-05-06", "2021-05-13", "2021-05-20", "2021-05-27", "2021-06-03", "2021-06-10")
a <- vacunas_edad$fecha # c("2021-04-01", "2021-04-08", "2021-04-15")
a <- as.Date(a)
library(animation)
library(ggtext)

saveGIF({
  for (date in a) {

    
    levels <- c("16 - 17 años", "18 - 24 años", "25 - 49 años", "50 - 59 años", "60 - 69 años", "70 - 79 años", "≥ 80 años")
    
    p1 <- ggplot(data = vacunas_edad %>% filter(fecha == as.Date(date)), aes(x = factor(edades, levels=levels), y = `% una dosis`, label = paste0(round(`% una dosis`, 2), '%'))) + 
      geom_col(fill = "#def090") +
      geom_col(data = vacunas_edad %>% filter(fecha == as.Date(date)), aes(x = factor(edades, levels=levels), y = `% dos dosis`),
               fill = "#18ac5b") + geom_hline(yintercept=100, colour = "grey") +
      scale_y_continuous(name = NULL, limits = range(0,110), breaks = c(0, 25, 50, 75, 100)) + scale_x_discrete(name = NULL, labels = vacunas_edad$edades) +
      theme_minimal() + coord_flip() + 
      geom_text(position = position_dodge(width = .9),    
                vjust = 0,    
                hjust = -0.25,
                size = 4.1) +
      labs(title = "Vacunación en Andalucía",
           subtitle = paste0("Verde claro: % con una dosis, Verde oscuro: % pauta completa. \n\n Fecha:  ", as.Date(date),"."),
           caption = "Fuente: Ministerio de Sanidad\nTwitter: @covidmalaga") +
      theme(
        plot.title = element_text(color="black", size=26, face="bold", hjust = 0.5),
        plot.subtitle = element_text(color = "black", size = 12, face = "italic", hjust = 0.5), 
        plot.caption = element_text(color = "black", size = 12, face="italic"),
        plot.margin=unit(c(1,1,1,1), "cm"),
        axis.text.x = element_text(color = "black", size = 13),
        axis.text.y = element_text(color = "black", size = 13)) 
      
    print(p1)
  }
}, movie.name = 'output_vacine.gif', interval = 0.8, ani.width = 800, ani.height = 418)

###########################################################################################
ggplot(una_dosis_malaga,aes(x=2, y=value, fill=variable)) +
  geom_bar(stat="identity") +
  coord_polar(theta = "y") +
  xlim(0.5,2.5)+theme_void() + 
  scale_fill_manual(values=c("grey90","#def090")) +
  geom_text(aes(label=paste(value, '%')), position = position_stack(vjust=0.5)) +
  labs(title = "Porcentaje de población con al menos una dosis",
       subtitle = paste("En Málaga. Población total: 1685920. Actualizado a fecha de ", max(una_dosis_malaga$fecha)),
       caption = "Fuente: Comunicado COVID, Junta de Andalucía.") +
  theme(
    plot.title = element_text(color="black", size=15, face="bold"),
    plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
    plot.caption = element_text(color = "black", size = 10, face="italic"),
    legend.position = "none")

