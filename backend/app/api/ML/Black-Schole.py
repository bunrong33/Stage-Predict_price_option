import numpy as np
from scipy.stats import norm 
import math as m

def Black_Scholes(S,K,r,T, sigma,type= 'c'):

    """
    
    Calculer le prix d'option (Call et Put) de la formule Black-Scholes
    Le but: Calculer p(Put) et c(Call)
    S: le prix initial des actions
    K: le prix d'exercice 
    sigma: la volatilité de prix des actions
    r: le taux d'interet sans risque
    T: la date d'échance

    """
    d_1 = ( np.log(S/K) +(r+m.pow(sigma,2) )*T )/(sigma*m.sqrt(T))
    d_2 = d_1 - sigma*m.sqrt(T)
    try:
        if type == "c":
            price  = S*norm.cdf(d_1,loc = 0,scale = 1) - K*m.exp(-r*T)*norm.cdf(d_2,loc = 0, scale = 1)
        elif type == "p":
            price  = K*m.exp(-r*T)*norm.cdf(-d_2,0,1) - S*norm.cdf(-d_1,0,1)
        return price
    except: 
        raise print("Les choix des parametres peut-être sont faux.")


def optionDelta(S,K,r,T, sigma,type= 'c' ):
    d_1 = ( np.log(S/K) +(r+m.pow(sigma,2))*T )/(sigma*m.sqrt(T))
    d_2 = d_1 - sigma*m.sqrt(T)
    try:
        if type == 'c':
            delta = m.exp(-r*T)*norm.cdf(d_1,0,1)
        elif type == 'd':
            delta = m.exp(-r*T)*(norm.cdf(d_1,0,1)-1)
        return delta
    except:
        raise print("Les choix des parametres sont faux")

def optionGamma(S,K,r,T, sigma,type= 'c' ):
    d_1 = ( np.log(S/K) +(r+m.pow(sigma,2) )*T )/(sigma*m.sqrt(T))
    d_2 = d_1 - sigma*m.sqrt(T)
    try:
        if type == "c":
            gamma = norm.pdf(d_1,0,1)*m.exp(-r*T)/(S*sigma*m.sqrt(T))
        elif type == "p":
            gamma = norm.pdf(d_1,0,1)*m.exp(-r*T)/(S*sigma*m.sqrt(T))
    
        return gamma

    except:
        pass


def optionVega(S,K,r,T, sigma,type= 'c' ):
    d_1 = ( np.log(S/K) +(r+m.pow(sigma,2) )*T )/(sigma*m.sqrt(T))
    d_2 = d_1 - sigma*m.sqrt(T)
    try:
        if type == "c":
            vega = S*m.sqrt(T)*norm.pdf(d_1)*m.exp(-r*T)
        elif type == "p": 
            vega = S*m.sqrt(T)*norm.pdf(d_1)*m.exp(-r*T)
        return vega
    except:
        raise print("Les choix des parametres sont faux")

def optionRho(S,K,r,T,sigma,type= 'c'):
    d_1 = ( np.log(S/K) +(r+m.pow(sigma,2) )*T )/(sigma*m.sqrt(T))
    d_2 = d_1 - sigma*m.sqrt(T)
    try:
        if type =="c":
            Rho = K*T*m.exp(-r*T)*norm.cdf(d_2)
        elif type == "p":
            Rho = K*T*m.exp(-r*T)*norm.cdf(d_2)
        return Rho
 
    except:
        raise print("Les choix du parametre sont faux.")
    
m = optionDelta(20,10,0.5,0.6,1,'c')
print(m)


